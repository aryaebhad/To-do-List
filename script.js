/**
 * Highly Advanced Temporal Task Engine with Completion Time Logging Architecture
 */
class LoggedTemporalEngine {
    constructor() {
        this.storageKey = "logged_temporal_engine_ledger";
        this.tasks = this._loadFromStorage();
        
        this.todoForm = document.getElementById("todoForm");
        this.taskInput = document.getElementById("taskInput");
        this.timeInput = document.getElementById("timeInput");
        this.taskGrid = document.getElementById("taskGrid");
        this.dateDisplay = document.getElementById("dateDisplay");
        this.completionRatio = document.getElementById("completionRatio");
        this.progressBar = document.getElementById("progressBar");

        this._initEvents();
        this._renderTimestamp();
        this.render();
        this._startGlobalTicker();
    }

    _loadFromStorage() {
        try {
            const rawData = localStorage.getItem(this.storageKey);
            return rawData ? JSON.parse(rawData) : [];
        } catch (e) {
            return [];
        }
    }

    _saveToStorage() {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(this.tasks));
        } catch (e) {}
    }

    _initEvents() {
        this.todoForm.addEventListener("submit", (e) => this._handleSubmit(e));
        const now = new Date();
        now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
        this.timeInput.min = now.toISOString().slice(0, 16);
    }

    _renderTimestamp() {
        this.dateDisplay.textContent = new Date().toLocaleDateString("en-US", { weekday: 'short', month: 'short', day: 'numeric' });
    }

    _sanitize(payload) {
        const structuralMap = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;' };
        return payload.trim().replace(/[&<>"']/g, match => structuralMap[match]);
    }

    _handleSubmit(e) {
        e.preventDefault();
        const verifiedText = this._sanitize(this.taskInput.value);
        const selectedDeadline = this.timeInput.value;

        if (!verifiedText || !selectedDeadline) {
            alert("Please input both a clear description and target milestone deadline.");
            return;
        }

        const newRecord = {
            id: crypto.randomUUID ? crypto.randomUUID() : `temp-${Date.now()}`,
            text: verifiedText,
            completed: false,
            deadline: new Date(selectedDeadline).toISOString(),
            completedAt: null // Explicitly default placeholder for incomplete state tracking
        };

        this.tasks.push(newRecord);
        this.taskInput.value = "";
        this.timeInput.value = "";
        this._saveToStorage();
        this.render();
    }

    /**
     * Toggles execution completion updates while programmatically locking logging parameters
     */
    toggleTaskState(targetId) {
        this.tasks = this.tasks.map(task => {
            if (task.id === targetId) {
                const changingState = !task.completed;
                return { 
                    ...task, 
                    completed: changingState,
                    // If marked finished, stamp current locale runtime string, otherwise drop memory reference
                    completedAt: changingState ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : null 
                };
            }
            return task;
        });
        this._saveToStorage();
        this.render();
    }

    purgeTaskRecord(targetId) {
        this.tasks = this.tasks.filter(task => task.id !== targetId);
        this._saveToStorage();
        this.render();
    }

    _calculateTimeRemaining(isoDeadlineString) {
        const difference = new Date(isoDeadlineString) - new Date();
        
        if (difference <= 0) {
            return { text: "OVERDUE", styleClass: "overdue" };
        }

        const totalSeconds = Math.floor(difference / 1000);
        const days = Math.floor(totalSeconds / 86400);
        const hours = Math.floor((totalSeconds % 86400) / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;

        const styleClass = totalSeconds < 3600 ? "warning" : "normal";
        
        let outputStr = "";
        if (days > 0) outputStr += `${days}d `;
        if (hours > 0 || days > 0) outputStr += `${hours}h `;
        outputStr += `${minutes}m ${seconds}s left`;

        return { text: outputStr, styleClass };
    }

    _startGlobalTicker() {
        setInterval(() => {
            this.tasks.forEach(task => {
                if (task.completed) return; 
                
                const timeBadgeElement = document.getElementById(`time-badge-${task.id}`);
                if (timeBadgeElement) {
                    const metrics = this._calculateTimeRemaining(task.deadline);
                    timeBadgeElement.textContent = metrics.text;
                    timeBadgeElement.className = `time-badge ${metrics.styleClass}`;
                }
            });
        }, 1000);
    }

    _updateMetrics() {
        const total = this.tasks.length;
        const complete = this.tasks.filter(t => t.completed).length;
        const dynamicYield = total === 0 ? 0 : Math.round((complete / total) * 100);

        this.completionRatio.textContent = `${complete}/${total}`;
        this.progressBar.style.width = `${dynamicYield}%`;
    }

    render() {
        this.taskGrid.innerHTML = "";
        
        if (this.tasks.length === 0) {
            this.taskGrid.innerHTML = `<li class="task-node" style="justify-content: center; color: var(--text-secondary); font-size: 0.9rem;">No operational workflows initialized</li>`;
            this._updateMetrics();
            return;
        }

        this.tasks.forEach(task => {
            const li = document.createElement("li");
            li.className = `task-node ${task.completed ? 'resolved' : ''}`;

            const metaContainer = document.createElement("div");
            metaContainer.className = "task-meta";
            metaContainer.addEventListener("click", () => this.toggleTaskState(task.id));

            const checkbox = document.createElement("div");
            checkbox.className = "custom-checkbox";

            const labelContainer = document.createElement("div");
            labelContainer.className = "label-container";

            const textSpan = document.createElement("span");
            textSpan.className = "task-label";
            textSpan.textContent = task.text;

            labelContainer.appendChild(textSpan);

            // Conditional rendering subsystem paths depending on record state context
            if (task.completed && task.completedAt) {
                const completionSpan = document.createElement("span");
                completionSpan.className = "completion-badge";
                completionSpan.textContent = `Completed at ${task.completedAt}`;
                labelContainer.appendChild(completionSpan);
            } else {
                const timeSpan = document.createElement("span");
                timeSpan.id = `time-badge-${task.id}`;
                const timeMetrics = this._calculateTimeRemaining(task.deadline);
                timeSpan.textContent = timeMetrics.text;
                timeSpan.className = `time-badge ${timeMetrics.styleClass}`;
                labelContainer.appendChild(timeSpan);
            }

            metaContainer.appendChild(checkbox);
            metaContainer.appendChild(labelContainer);

            const deleteButton = document.createElement("button");
            deleteButton.className = "erase-trigger";
            deleteButton.innerHTML = "&times;";
            deleteButton.addEventListener("click", (e) => {
                e.stopPropagation();
                this.purgeTaskRecord(task.id);
            });

            li.appendChild(metaContainer);
            li.appendChild(deleteButton);
            this.taskGrid.appendChild(li);
        });

        this._updateMetrics();
    }
}

document.addEventListener("DOMContentLoaded", () => {
    window.AppRuntimeEngine = new LoggedTemporalEngine();
});
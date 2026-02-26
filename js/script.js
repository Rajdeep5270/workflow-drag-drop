document.addEventListener("DOMContentLoaded", () => {

    const columns = ["pending", "active", "completed"];
    const showInputBtn = document.getElementById("showInputBtn");
    const inputContainer = document.getElementById("inputContainer");
    const taskInput = document.getElementById("taskInput");
    const saveTaskBtn = document.getElementById("saveTaskBtn");
    const cancelTaskBtn = document.getElementById("cancelTaskBtn");

    let dragged = null;

    // ===============================
    // LOCAL STORAGE FUNCTIONS
    // ===============================

    const saveToLocalStorage = () => {
        const data = {};

        columns.forEach(id => {
            const col = document.getElementById(id);
            data[id] = [...col.querySelectorAll(".task")].map(task => ({
                title: task.querySelector(".task-title").innerText
            }));
        });

        localStorage.setItem("kanbanData", JSON.stringify(data));
    };

    const loadFromLocalStorage = () => {
        const saved = JSON.parse(localStorage.getItem("kanbanData"));
        if (!saved) return;

        columns.forEach(id => {
            const col = document.getElementById(id);
            col.innerHTML = "";

            saved[id]?.forEach(task => {
                const taskElement = createTask(task.title);
                handleMove(col, taskElement, false); // false = don't resave while loading
            });
        });

        updateUI();
    };

    // ===============================
    // UI HELPERS
    // ===============================

    const updateUI = () => {
        columns.forEach(id => {
            document.getElementById(`${id}-count`).innerText =
                document.getElementById(id).children.length;
        });
    };

    showInputBtn.addEventListener("click", () => {
        inputContainer.classList.toggle("hidden");

        if (!inputContainer.classList.contains("hidden")) {
            taskInput.focus();
            showInputBtn.classList.add("scale-0");
        }
    });

    const hideInput = () => {
        inputContainer.classList.add("hidden");
        showInputBtn.classList.remove("scale-0");
        taskInput.value = "";
    };

    cancelTaskBtn.addEventListener("click", hideInput);

    // ===============================
    // TASK CREATION
    // ===============================

    function createTask(title) {
        const card = document.createElement("div");
        card.className =
            "task bg-slate-800 p-4 md:p-5 rounded-[1.5rem] shadow-lg border border-slate-700 cursor-grab active:cursor-grabbing relative group transition-all duration-300 select-none";
        card.setAttribute("draggable", "true");

        card.innerHTML = `
        <div class="flex justify-between items-start mb-3">
            <p class="task-title text-slate-100 font-bold text-sm md:text-[15px] leading-tight pr-6">${title}</p>
            <button class="delete absolute top-4 right-4 text-slate-500 hover:text-red-400 transition-colors">
               <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
               </svg>
            </button>
        </div>

        <div class="mobile-actions flex flex-wrap gap-2 mb-4 lg:hidden">
            <button data-move="pending" class="move-btn flex-1 bg-slate-900/50 text-slate-400 text-[10px] font-bold py-2 rounded-lg border border-slate-700 hover:bg-slate-700 transition-colors">Pending</button>
            <button data-move="active" class="move-btn flex-1 bg-indigo-500/10 text-indigo-400 text-[10px] font-bold py-2 rounded-lg border border-indigo-500/20 hover:bg-indigo-500/20 transition-colors">Active</button>
            <button data-move="completed" class="move-btn flex-1 bg-emerald-500/10 text-emerald-400 text-[10px] font-bold py-2 rounded-lg border border-emerald-500/20 hover:bg-emerald-500/20 transition-colors">Done</button>
        </div>

        <div class="flex items-center justify-between border-t border-slate-700/50 pt-3">
            <div class="flex items-center gap-2">
                <div class="w-6 h-6 rounded-lg bg-slate-900/50 border border-slate-700 flex items-center justify-center">
                    <div class="status-dot w-1.5 h-1.5 rounded-full bg-slate-500"></div>
                </div>
                <span class="status-text text-[9px] font-extrabold uppercase tracking-widest text-slate-400">Pending</span>
            </div>
            <div class="text-[9px] font-bold text-slate-600 uppercase italic tracking-tighter">Task</div>
        </div>
        `;

        // Mobile move buttons
        card.querySelectorAll(".move-btn").forEach(btn => {
            btn.addEventListener("click", () => {
                const targetCol = document.getElementById(btn.dataset.move);
                handleMove(targetCol, card);
            });
        });

        return card;
    }

    // ===============================
    // MOVE FUNCTION
    // ===============================

    const handleMove = (container, item, shouldSave = true) => {
        const id = container.id;
        const title = item.querySelector(".task-title");
        const dot = item.querySelector(".status-dot");
        const statusText = item.querySelector(".status-text");

        if (id === "completed") {
            title.classList.add("line-through", "text-slate-400");
            dot.className = "status-dot w-1.5 h-1.5 rounded-full bg-emerald-500";
            statusText.innerText = "Completed";
            statusText.className =
                "status-text text-[9px] font-extrabold uppercase tracking-widest text-emerald-500";
        } else if (id === "active") {
            title.classList.remove("line-through", "text-slate-400");
            dot.className =
                "status-dot w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse";
            statusText.innerText = "Active";
            statusText.className =
                "status-text text-[9px] font-extrabold uppercase tracking-widest text-indigo-600";
        } else {
            title.classList.remove("line-through", "text-slate-400");
            dot.className =
                "status-dot w-1.5 h-1.5 rounded-full bg-slate-300";
            statusText.innerText = "Pending";
            statusText.className =
                "status-text text-[9px] font-extrabold uppercase tracking-widest text-slate-400";
        }

        container.appendChild(item);
        updateUI();

        if (shouldSave) saveToLocalStorage();
    };

    // ===============================
    // EVENT LISTENERS
    // ===============================

    saveTaskBtn.addEventListener("click", () => {
        if (taskInput.value.trim()) {
            const newTask = createTask(taskInput.value.trim());
            document.getElementById("pending").prepend(newTask);
            updateUI();
            saveToLocalStorage();
            hideInput();
        }
    });

    document.addEventListener("click", (e) => {
        const del = e.target.closest(".delete");
        if (del) {
            del.closest(".task").remove();
            updateUI();
            saveToLocalStorage();
        }
    });

    // Desktop Drag & Drop
    document.addEventListener("dragstart", (e) => {
        if (e.target.classList.contains("task")) {
            dragged = e.target;
            setTimeout(() => e.target.classList.add("dragging"), 0);
        }
    });

    document.addEventListener("dragend", (e) => {
        if (e.target.classList.contains("task")) {
            e.target.classList.remove("dragging");
            dragged = null;
        }
    });

    columns.forEach(id => {
        const col = document.getElementById(id);

        col.addEventListener("dragover", (e) => {
            e.preventDefault();
            col.classList.add("drag-over");
        });

        col.addEventListener("dragleave", () => {
            col.classList.remove("drag-over");
        });

        col.addEventListener("drop", (e) => {
            e.preventDefault();
            col.classList.remove("drag-over");
            if (dragged) handleMove(col, dragged);
        });
    });

    // Load stored tasks when page opens
    loadFromLocalStorage();
});
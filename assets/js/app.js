const subjects = [
    "Statistics","Probability","Linear Algebra","Calculus",
    "Geometry","Trigonometry","Optimization",
    "Differential Equations","Discrete Mathematics","Numerical Analysis"
];

const modules = [
    "Dashboard","Calendar","Journal","Tasks","Study Tracker",
    "Goals","Reports","Settings"
];

const defaults = {
    journal:[],tasks:[],study:[],events:[],goals:[]
};

let data = window.todjeInitialData || defaults;
let current = "Dashboard";
let calendarDate = new Date();

function dateKey(d = new Date()){
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

let selectedDate = dateKey();

function save(){
    window.todjeSyncSave(data);
}

function esc(v){
    return String(v ?? "").replace(/[&<>"']/g,c=>({
        "&":"&amp;","<":"&lt;",">":"&gt;",
        '"':"&quot;","'":"&#39;"
    })[c]);
}

function toggleMenu(){
    document.getElementById("sidebar").classList.toggle("open");
}

function navigate(page){
    current=page;
    document.getElementById("page-title").textContent=page;
    document.getElementById("sidebar").classList.remove("open");
    document.getElementById("navigation").innerHTML=modules.map(m=>
        `<button class="${m===page?"active":""}" onclick="navigate('${m}')">${m}</button>`
    ).join("");
    render();
}

function card(title,value){
    return `<div class="card"><div class="muted">${title}</div><div class="stat">${value}</div></div>`;
}

function studyHours(){
    return data.study.reduce((sum,s)=>sum+Number(s.minutes),0)/60;
}

function completion(){
    return data.tasks.length?
        Math.round(data.tasks.filter(t=>t.done).length/data.tasks.length*100):0;
}

function dashboard(){
    return `
    <div class="hero">
        <h1>Your future starts today.</h1>
        <p>Build knowledge, discipline and consistency.</p>
    </div>
    <div class="grid">
        ${card("Study hours",studyHours().toFixed(1))}
        ${card("Journal entries",data.journal.length)}
        ${card("Completed tasks",data.tasks.filter(t=>t.done).length)}
        ${card("Task completion",completion()+"%")}
    </div>
    <div class="card">
        <h3>Mathematics Roadmap</h3>
        ${subjects.map(s=>{
            const hours=data.study.filter(x=>x.subject===s)
                .reduce((a,b)=>a+Number(b.minutes),0)/60;
            return `<div>${s}<span class="muted"> - ${hours.toFixed(1)} hours</span></div>
                <div class="progress"><span style="width:${Math.min(hours/100*100,100)}%"></span></div>`;
        }).join("")}
        <p class="muted">Progress bars represent hours toward a 100-hour practice target, not mastery.</p>
    </div>`;
}

function journal(){
    return `<div class="card">
        <h3>${esc(tj("New journal entry"))}</h3>
        <form onsubmit="addJournal(event)">
            <label>${esc(tj("Date"))}</label>
            <input name="date" type="date" value="${dateKey()}" required>
            <label>${esc(tj("Title"))}</label>
            <input name="title" placeholder="Today's achievements" required>
            <label>${esc(tj("What did you learn today?"))}</label>
            <textarea name="body" required></textarea>
            <label>${esc(tj("Challenges"))}</label>
            <textarea name="challenges"></textarea>
            <label>${esc(tj("Tomorrow's objectives"))}</label>
            <textarea name="tomorrow"></textarea>
            <button class="primary">${esc(tj("Save entry"))}</button>
        </form>
    </div>
    <div class="card"><h3>${esc(tj("Journal history"))}</h3>
    ${data.journal.slice().reverse().map(j=>`
        <div class="item"><div>
        <strong>${esc(j.title)}</strong>
        <p class="muted">${esc(j.date)}</p>
        <p>${esc(j.body)}</p>
        <p>${esc(j.challenges)}</p>
        <p>${esc(j.tomorrow)}</p>
        </div></div>`).join("")||"No entries yet."}</div>`;
}

function addJournal(e){
    e.preventDefault();
    data.journal.push(Object.fromEntries(new FormData(e.target)));
    save();render();
}

function tasks(){
    return `<div class="card"><h3>New task</h3>
        <form onsubmit="addTask(event)">
        <input name="title" placeholder="Task name" required>
        <input name="date" type="date" value="${dateKey()}" required>
        <button class="primary">Add task</button>
        </form></div>
        <div class="card"><h3>My tasks</h3>
        ${data.tasks.map((t,i)=>`<div class="item">
        <div><strong>${esc(t.title)}</strong>
        <div class="muted">${esc(t.date)}</div></div>
        <button class="secondary" onclick="toggleTask(${i})">${t.done?"Completed":"Complete"}</button>
        </div>`).join("")||"No tasks yet."}</div>`;
}

function addTask(e){
    e.preventDefault();
    data.tasks.push({...Object.fromEntries(new FormData(e.target)),done:false});
    save();render();
}

function toggleTask(i){
    data.tasks[i].done=!data.tasks[i].done;
    save();render();
}

function study(){
    return `<div class="card"><h3>Record study session</h3>
    <form onsubmit="addStudy(event)">
    <label>Subject</label>
    <select name="subject">${subjects.concat(["AI","Robotics","Python","Other"]).map(s=>`<option>${s}</option>`).join("")}</select>
    <label>Duration in minutes</label>
    <input name="minutes" type="number" min="1" max="1440" required>
    <label>${esc(tj("Date"))}</label>
    <input name="date" type="date" value="${dateKey()}" required>
    <label>Notes</label>
    <textarea name="notes"></textarea>
    <button class="primary">Save session</button>
    </form></div>
    <div class="card"><h3>Study history</h3>
    ${data.study.slice().reverse().map(s=>`<div class="item">
    <div><strong>${esc(s.subject)}</strong><p class="muted">${esc(s.date)}</p></div>
    <strong>${esc(s.minutes)} min</strong></div>`).join("")||"No sessions yet."}</div>`;
}

function addStudy(e){
    e.preventDefault();
    data.study.push(Object.fromEntries(new FormData(e.target)));
    save();render();
}

function calendar(){
    const y=calendarDate.getFullYear(),m=calendarDate.getMonth();
    const first=(new Date(y,m,1).getDay()+6)%7;
    const count=new Date(y,m+1,0).getDate();
    let days="";
    for(let i=0;i<first;i++)days+="<div></div>";
    for(let d=1;d<=count;d++){
        const key=dateKey(new Date(y,m,d));
        const has=data.events.some(e=>e.date===key)||data.tasks.some(t=>t.date===key);
        days+=`<button class="day ${key===selectedDate?"selected":""} ${has?"has-event":""}" onclick="selectDate('${key}')">${d}</button>`;
    }
    return `<div class="card">
    <div class="calendar-header">
    <button class="secondary" aria-label="Previous month" onclick="moveMonth(-1)">&#8249;</button>
    <strong>${calendarDate.toLocaleDateString(TodjeI18n.locale(),{month:"long",year:"numeric"})}</strong>
    <button class="secondary" aria-label="Next month" onclick="moveMonth(1)">&#8250;</button></div>
    <div class="calendar">
    ${["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d=>`<div class="weekday">${esc(tj(d))}</div>`).join("")}
    ${days}</div></div>
    <div class="card"><h3>Schedule - ${selectedDate}</h3>
    <form onsubmit="addEvent(event)">
    <input name="title" placeholder="Activity" required>
    <input name="time" type="time" required>
    <button class="primary">Add activity</button>
    </form>
    ${data.events.filter(e=>e.date===selectedDate).sort((a,b)=>a.time.localeCompare(b.time)).map(e=>`<div class="item">${esc(e.time)} - ${esc(e.title)}</div>`).join("")}
    ${data.tasks.filter(t=>t.date===selectedDate).map(t=>`<div class="item">${esc(t.title)} - ${t.done?"Completed":"Pending"}</div>`).join("")}
    </div>`;
}

function moveMonth(n){
    calendarDate=new Date(calendarDate.getFullYear(),calendarDate.getMonth()+n,1);
    selectedDate=dateKey(calendarDate);
    render();
}

function selectDate(d){selectedDate=d;render();}

function addEvent(e){
    e.preventDefault();
    data.events.push({...Object.fromEntries(new FormData(e.target)),date:selectedDate});
    save();render();
}

function goals(){
    return `<div class="card"><h3>New objective</h3>
    <form onsubmit="addGoal(event)">
    <input name="title" placeholder="Your objective" required>
    <input name="date" type="date" required>
    <button class="primary">Save objective</button>
    </form></div>
    <div class="card"><h3>My objectives</h3>
    ${data.goals.map((g,i)=>`<div class="item"><div>
    <strong>${esc(g.title)}</strong><p class="muted">${esc(g.date)}</p></div>
    <button class="secondary" onclick="toggleGoal(${i})">${g.done?"Achieved":"Mark achieved"}</button></div>`).join("")||"No objectives yet."}</div>`;
}

function addGoal(e){
    e.preventDefault();
    data.goals.push({...Object.fromEntries(new FormData(e.target)),done:false});
    save();render();
}

function toggleGoal(i){data.goals[i].done=!data.goals[i].done;save();render();}

function reports(){
    return `<div class="card">
    <h3>Personal performance report</h3>
    <p class="muted">Select a reporting period.</p>
    <select id="period" onchange="reportSummary()">
    <option value="daily">Daily</option>
    <option value="weekly">Last 7 days</option>
    <option value="monthly">This month</option>
    <option value="annual">This year</option>
    <option value="all">All time</option>
    </select>
    <div id="report-summary"></div>
    <button class="primary" onclick="window.print()">Print / Save PDF</button>
    </div>`;
}

function reportSummary(){
    const period=document.getElementById("period").value;
    const now=new Date();
    const today=dateKey(now);
    const week=new Date(now);week.setDate(week.getDate()-6);
    function matches(d){
        if(period==="all")return true;
        if(d>today)return false;
        if(period==="daily")return d===today;
        if(period==="weekly")return d>=dateKey(week);
        if(period==="monthly")return d.startsWith(today.slice(0,7));
        return d.startsWith(today.slice(0,4));
    }
    const sessions=data.study.filter(s=>matches(s.date));
    const tasks=data.tasks.filter(t=>matches(t.date));
    const hours=sessions.reduce((a,b)=>a+Number(b.minutes),0)/60;
    document.getElementById("report-summary").innerHTML=`
    <div class="grid">
    ${card("Study hours",hours.toFixed(1))}
    ${card("Journal entries",data.journal.filter(j=>matches(j.date)).length)}
    ${card("Completed tasks",tasks.filter(t=>t.done).length)}
    ${card("Study sessions",sessions.length)}
    </div>
    <h3>Subject performance</h3>
    ${[...new Set(sessions.map(s=>s.subject))].map(s=>`
    <div class="item">${esc(s)}<strong>${(sessions.filter(x=>x.subject===s).reduce((a,b)=>a+Number(b.minutes),0)/60).toFixed(1)}h</strong></div>`).join("")||"No study sessions in this period."}`;
}

function settings(){
    return `<div class="card"><h3>Data and backup</h3>
    <p>Your records are stored locally on this device.</p>
    <button class="primary" onclick="exportData()">Download backup</button>
    <p class="muted">Keep regular backups. Clearing browser data may delete your records.</p>
    </div>`;
}

function exportData(){
    const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob);
    const a=document.createElement("a");
    a.href=url;a.download="todje-backup-"+dateKey()+".json";a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function render(){
    const views={
        "Dashboard":dashboard,"Calendar":calendar,"Journal":journal,
        "Tasks":tasks,"Study Tracker":study,"Goals":goals,
        "Reports":reports,"Settings":settings
    };
    document.getElementById("content").innerHTML=views[current]();
    if(current==="Reports")reportSummary();
}

document.getElementById("today").textContent=new Date().toLocaleDateString(TodjeI18n.locale(),{
    month:"short",day:"numeric",year:"numeric"
});

navigate("Dashboard");

if("serviceWorker" in navigator){
    navigator.serviceWorker.register("./sw.js").catch(console.error);
}

/* PROGRESSOS PRODUCTIVITY UPGRADE */

let activityYear = new Date().getFullYear();
let editingTask = -1;

const categories = [
    "Mathematics","University","Programming",
    "Research","Robotics","Personal","Health","Other"
];

function activityCount(date){
    return data.tasks.filter(t =>
        t.done && (t.completedDate || t.date) === date
    ).length
    + data.journal.filter(j => j.date === date).length
    + data.study.filter(s => s.date === date).length
    + data.events.filter(e =>
        e.done && (e.completedDate || e.date) === date
    ).length
    + data.goals.filter(g =>
        g.done && g.completedDate === date
    ).length;
}

function activityLevel(n){
    if(n === 0) return 0;
    if(n <= 2) return 1;
    if(n <= 4) return 2;
    if(n <= 6) return 3;
    return 4;
}

function activityStreaks(){
    let longest = 0;
    let running = 0;
    let current = 0;

    const dates = [
        ...data.tasks.map(t => t.completedDate || t.date),
        ...data.journal.map(j => j.date),
        ...data.study.map(s => s.date),
        ...data.events.map(e => e.completedDate || e.date),
        ...data.goals.map(g => g.completedDate)
    ].filter(d => d && d <= dateKey()).sort();

    if(!dates.length) return {current,longest};

    const start = new Date(dates[0] + "T12:00:00");
    const today = dateKey();

    for(let d = new Date(start); dateKey(d) <= today; d.setDate(d.getDate()+1)){
        running = activityCount(dateKey(d)) > 0 ? running+1 : 0;
        longest = Math.max(longest,running);
    }

    const d = new Date();
    if(!activityCount(dateKey(d))) d.setDate(d.getDate()-1);

    while(activityCount(dateKey(d)) > 0){
        current++;
        d.setDate(d.getDate()-1);
    }

    return {current,longest};
}

function activityHeatmap(){
    const first = new Date(activityYear,0,1);
    const last = new Date(activityYear,11,31);
    const start = new Date(first);
    start.setDate(start.getDate()-(start.getDay()+6)%7);

    let weeks = "";
    let total = 0;
    let activeDays = 0;

    for(let d = new Date(start); d <= last;){
        let cells = "";
        let month = "";

        for(let i=0;i<7;i++){
            const key = dateKey(d);

            if(d.getFullYear() === activityYear){
                if(d.getDate() === 1){
                    month = d.toLocaleDateString(TodjeI18n.locale(),{month:"short"});
                }

                const n = key <= dateKey() ? activityCount(key) : 0;
                total += n;
                if(n) activeDays++;

                cells += `<button
                    class="heat-cell level-${activityLevel(n)}"
                    title="${key}: ${n} activities"
                    aria-label="${key}: ${n} activities"
                    onclick="openActivityDay('${key}')">
                </button>`;
            }else{
                cells += `<span class="heat-empty"></span>`;
            }

            d.setDate(d.getDate()+1);
        }

        weeks += `<div class="heat-week">
            <div class="heat-month">${month}</div>
            ${cells}
        </div>`;
    }

    const streak = activityStreaks();

    return `<div class="card activity-card">
        <div class="section-heading">
            <div>
                <h3>Activity overview</h3>
                <p class="muted">${total} completed activities in ${activityYear}</p>
            </div>
            <div class="year-control">
                <button class="secondary" onclick="changeActivityYear(-1)">&#8249;</button>
                <strong>${activityYear}</strong>
                <button class="secondary" onclick="changeActivityYear(1)">&#8250;</button>
            </div>
        </div>

        <div class="heat-scroll">
            <div class="heatmap">
                <div class="heat-labels">
                    <span></span><span>Mon</span><span></span>
                    <span>Wed</span><span></span>
                    <span>Fri</span><span></span><span></span>
                </div>
                ${weeks}
            </div>
        </div>

        <div class="heat-legend">
            Less
            ${[0,1,2,3,4].map(n =>
                `<span class="heat-cell level-${n}"></span>`
            ).join("")}
            More
        </div>

        <div class="activity-stats">
            <div><strong>${activeDays}</strong><span>Active days</span></div>
            <div><strong>${streak.current}</strong><span>Current streak</span></div>
            <div><strong>${streak.longest}</strong><span>Longest streak</span></div>
            <div><strong>${total}</strong><span>Activities this year</span></div>
        </div>
    </div>`;
}

function changeActivityYear(n){
    activityYear += n;
    render();
}

function openActivityDay(key){
    selectedDate = key;
    calendarDate = new Date(key+"T12:00:00");
    navigate("Calendar");
}

function taskStatus(t){
    if(t.done) return "Completed";

    const deadline = new Date(t.date+"T"+(t.end || "23:59"));

    if(deadline < new Date()) return "Overdue";

    if(t.start && new Date(t.date+"T"+t.start) <= new Date()){
        return "In progress";
    }

    return "Pending";
}

function durationText(start,end){
    if(!start || !end) return "Not specified";

    const a = start.split(":").map(Number);
    const b = end.split(":").map(Number);
    const minutes = b[0]*60+b[1]-a[0]*60-a[1];

    if(minutes <= 0) return "Invalid time";

    return `${Math.floor(minutes/60)}h ${minutes%60}m`;
}

function tasks(){
    const t = editingTask >= 0 ? data.tasks[editingTask] : {};

    return `<div class="card">
        <h3>${editingTask >= 0 ? "Edit task" : "Create new task"}</h3>

        <form onsubmit="addTask(event)">
            <label>Task name</label>
            <input name="title" value="${esc(t.title)}" required>

            <label>Description</label>
            <textarea name="description">${esc(t.description)}</textarea>

            <div class="form-grid">
                <div>
                    <label>Category</label>
                    <select name="category">
                        ${categories.map(c =>
                            `<option ${t.category===c?"selected":""}>${c}</option>`
                        ).join("")}
                    </select>
                </div>

                <div>
                    <label>Priority</label>
                    <select name="priority">
                        ${["Medium","High","Low"].map(p =>
                            `<option ${t.priority===p?"selected":""}>${p}</option>`
                        ).join("")}
                    </select>
                </div>

                <div>
                    <label>Scheduled date</label>
                    <input type="date" name="date"
                        value="${esc(t.date || dateKey())}" required>
                </div>

                <div>
                    <label>Start time</label>
                    <input type="time" name="start"
                        value="${esc(t.start || "08:00")}"
                        onchange="updateDuration(this.form)" required>
                </div>

                <div>
                    <label>Completion deadline</label>
                    <input type="time" name="end"
                        value="${esc(t.end || "10:00")}"
                        onchange="updateDuration(this.form)" required>
                </div>

                <div>
                    <label>Expected duration</label>
                    <input id="expected-duration" readonly
                        value="${durationText(t.start||"08:00",t.end||"10:00")}">
                </div>
            </div>

            <button class="primary">Save task</button>

            ${editingTask>=0 ?
                `<button type="button" class="secondary"
                    onclick="cancelTaskEdit()">${esc(tj("Cancel"))}</button>`:""}
        </form>
    </div>

    <div class="card">
        <h3>My tasks (${data.tasks.length})</h3>

        ${data.tasks.map((t,i)=>taskItem(t,i)).join("") || "No tasks yet."}
    </div>`;
}

function updateDuration(form){
    document.getElementById("expected-duration").value =
        durationText(form.elements.start.value,form.elements.end.value);
}

function addTask(e){
    e.preventDefault();

    const values = Object.fromEntries(new FormData(e.target));

    if(values.end <= values.start){
        alert("The deadline must be after the start time.");
        return;
    }

    if(editingTask >= 0){
        data.tasks[editingTask] = {
            ...data.tasks[editingTask],...values
        };
    }else{
        data.tasks.push({
            ...values,
            done:false,
            createdAt:new Date().toISOString()
        });
    }

    editingTask = -1;
    save();
    render();
}

function taskItem(t,i){
    const status = taskStatus(t);

    return `<div class="task-card">
        <div class="section-heading">
            <strong>${esc(t.title)}</strong>
            <span class="task-status ${status.toLowerCase().replace(" ","-")}">
                ${status}
            </span>
        </div>

        <p>${esc(t.description)}</p>

        <div class="task-meta">
            <span>${esc(t.category || "General")}</span>
            <span>${esc(t.priority || "Medium")} priority</span>
            <span>${esc(t.date)}</span>
        </div>

        <p class="muted">
            ${esc(t.start || "--:--")} - ${esc(t.end || "--:--")}
            | ${durationText(t.start,t.end)}
        </p>

        ${t.completedAt ? `
            <p class="completion-info">
                Completed: ${esc(new Date(t.completedAt).toLocaleString())}
            </p>`:""}

        <div class="task-actions">
            <button class="primary" onclick="toggleTask(${i})">
                ${t.done?"Reopen":"Mark complete"}
            </button>

            <button class="secondary" onclick="editTask(${i})">${esc(tj("Edit"))}</button>
            <button class="secondary danger" onclick="deleteTask(${i})">${esc(tj("Delete"))}</button>
        </div>
    </div>`;
}

function toggleTask(i){
    const t = data.tasks[i];

    t.done = !t.done;
    t.completedAt = t.done ? new Date().toISOString() : null;
    t.completedDate = t.done ? dateKey() : null;

    save();
    render();
}

function editTask(i){
    editingTask = i;
    navigate("Tasks");
    window.scrollTo(0,0);
}

function cancelTaskEdit(){
    editingTask = -1;
    render();
}

function deleteTask(i){
    if(!confirm("Delete this task?")) return;

    data.tasks.splice(i,1);
    editingTask = -1;
    save();
    render();
}

function toggleGoal(i){
    const g = data.goals[i];
    g.done = !g.done;
    g.completedDate = g.done ? dateKey() : null;
    save();
    render();
}

function toggleEvent(i){
    const e = data.events[i];
    e.done = !e.done;
    e.completedDate = e.done ? dateKey() : null;
    e.completedAt = e.done ? new Date().toISOString() : null;
    save();
    render();
}

function calendar(){
    const y = calendarDate.getFullYear();
    const m = calendarDate.getMonth();
    const first = (new Date(y,m,1).getDay()+6)%7;
    const count = new Date(y,m+1,0).getDate();

    let days = "";

    for(let i=0;i<first;i++) days += "<div></div>";

    for(let d=1;d<=count;d++){
        const key = dateKey(new Date(y,m,d));
        const n = activityCount(key);
        const scheduled = data.tasks.some(t=>t.date===key)
            || data.events.some(e=>e.date===key);

        days += `<button
            class="day level-${activityLevel(n)}
                ${key===selectedDate?"selected":""}
                ${scheduled?"has-event":""}"
            onclick="selectDate('${key}')">
            <strong>${d}</strong>
            <small>${n ? n+" done" : scheduled?"Planned":""}</small>
        </button>`;
    }

    const planned = data.tasks.filter(t=>t.date===selectedDate);
    const completed = planned.filter(t=>t.done).length;

    return activityHeatmap()+`
    <div class="card">
        <div class="calendar-header">
            <button class="secondary" aria-label="Previous month" onclick="moveMonth(-1)">&#8249;</button>
            <strong>${calendarDate.toLocaleDateString(TodjeI18n.locale(),{
                month:"long",year:"numeric"
            })}</strong>
            <button class="secondary" aria-label="Next month" onclick="moveMonth(1)">&#8250;</button>
        </div>

        <div class="calendar">
            ${["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d=>
                `<div class="weekday">${esc(tj(d))}</div>`).join("")}
            ${days}
        </div>
    </div>

    <div class="card">
        <h3>${selectedDate}</h3>

        <div class="daily-progress">
            <strong>${completed} / ${planned.length} scheduled tasks completed</strong>
            <div class="progress" role="progressbar" aria-label="Scheduled task completion" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${planned.length?Math.round(completed/planned.length*100):0}">
                <span style="width:${planned.length?completed/planned.length*100:0}%"></span>
            </div>
            <p>${activityCount(selectedDate)} activities recorded for this date.</p>
        </div>

        <h3>Scheduled tasks</h3>

        ${data.tasks.map((t,i)=>
            t.date===selectedDate?taskItem(t,i):""
        ).join("") || `<p class="muted todje-calendar-empty">${esc(tj("No scheduled tasks."))}</p>`}
    </div>

    <div class="card">
        <h3>Completed activity history</h3>

        ${data.tasks.filter(t=>t.done &&
            (t.completedDate||t.date)===selectedDate)
            .map(t=>`<div class="item">${esc(t.title)} - Task</div>`).join("")}

        ${data.study.filter(s=>s.date===selectedDate)
            .map(s=>`<div class="item">${esc(s.subject)} - ${esc(s.minutes)} min</div>`).join("")}

        ${data.journal.filter(j=>j.date===selectedDate)
            .map(j=>`<div class="item">${esc(j.title)} - Journal</div>`).join("")}

        ${data.events.filter(e=>e.done &&
            (e.completedDate||e.date)===selectedDate)
            .map(e=>`<div class="item">${esc(e.title)} - Activity</div>`).join("")}

        ${data.goals.filter(g=>g.done && g.completedDate===selectedDate)
            .map(g=>`<div class="item">${esc(g.title)} - Goal</div>`).join("")}
    </div>

    <div class="card">
        <h3>Schedule an activity</h3>

        <form onsubmit="addEvent(event)">
            <input name="title" placeholder="Activity name" required>
            <input name="time" type="time" required>
            <button class="primary">Add activity</button>
        </form>

        ${data.events.map((e,i)=>e.date===selectedDate?
            `<div class="item">
                <div>${esc(e.time)} - ${esc(e.title)}</div>
                <button class="secondary" onclick="toggleEvent(${i})">
                    ${e.done?"Completed":"Complete"}
                </button>
            </div>`:"").join("")}
    </div>`;
}

const originalDashboard = dashboard;

dashboard = function(){
    return originalDashboard()+activityHeatmap();
};

render();


/* PROGRESSOS LIFE MANAGEMENT */

data.routines ??= [];
data.routineLogs ??= {};
data.focusSessions ??= [];
data.customCategories ??= [];
data.timer ??= null;

["Daily Routine","Health","Finance","Career",
"Personal Development","Spiritual Life","Projects"].forEach(c=>{
    if(!categories.includes(c)) categories.push(c);
});

data.customCategories.forEach(c=>{
    if(!categories.includes(c)) categories.push(c);
});

modules.splice(4,0,"Daily Routine","Habit Tracker","Focus Timer");

let routineDate = dateKey();
let habitDate = dateKey();

function routineKey(id,date){
    return id+"_"+date;
}

function routineDue(r,date){
    if(date < r.createdDate) return false;
    if(r.archivedDate && date >= r.archivedDate) return false;
    const day = new Date(date+"T12:00:00").getDay();
    if(r.repeat==="Weekdays") return day>=1 && day<=5;
    if(r.repeat==="Weekends") return day===0 || day===6;
    return true;
}

function dailyRoutines(date){
    return data.routines.filter(r=>routineDue(r,date));
}

function routineCompleted(r,date){
    return Boolean(data.routineLogs[routineKey(r.id,date)]);
}

function addRoutine(e,type){
    e.preventDefault();
    const values=Object.fromEntries(new FormData(e.target));

    if(values.end<=values.start){
        alert("End time must be after start time.");
        return;
    }

    data.routines.push({
        ...values,
        id:crypto.randomUUID(),
        type:type,
        createdDate:dateKey()
    });

    save();
    render();
}

function toggleRoutine(id,date){
    if(date>dateKey()){
        alert("Future activities cannot be completed.");
        return;
    }

    const key=routineKey(id,date);

    if(data.routineLogs[key]){
        delete data.routineLogs[key];
    }else{
        data.routineLogs[key]={
            completedAt:new Date().toISOString(),
            completedDate:dateKey()
        };
    }

    save();
    render();
}

function archiveRoutine(id){
    if(!confirm("Stop scheduling this activity?")) return;

    const r=data.routines.find(x=>x.id===id);
    if(r) r.archivedDate=dateKey();

    save();
    render();
}

function routineForm(type){
    return `<div class="card">
        <h3>Create ${type==="habit"?"a habit":"a daily routine"}</h3>

        <form onsubmit="addRoutine(event,'${type}')">
            <label>Activity name</label>
            <input name="title"
                placeholder="${type==="habit"?"Read 20 pages":"Wake up early"}"
                required>

            <label>Category</label>
            <select name="category">
                ${categories.map(c=>`<option>${esc(c)}</option>`).join("")}
            </select>

            <label>Repeat</label>
            <select name="repeat">
                <option>Every day</option>
                <option>Weekdays</option>
                <option>Weekends</option>
            </select>

            <div class="form-grid">
                <div>
                    <label>Start time</label>
                    <input type="time" name="start" value="06:00" required>
                </div>
                <div>
                    <label>Completion deadline</label>
                    <input type="time" name="end" value="07:00" required>
                </div>
            </div>

            <button class="primary">Create activity</button>
        </form>
    </div>`;
}

function routineItem(r,date){
    const done=routineCompleted(r,date);
    const log=data.routineLogs[routineKey(r.id,date)];

    return `<div class="routine-item">
        <button class="routine-check ${done?"checked":""}"
            onclick="toggleRoutine('${r.id}','${date}')">
            ${done?"&#10003;":""}
        </button>

        <div class="routine-details">
            <strong class="${done?"finished":""}">${esc(r.title)}</strong>
            <div class="muted">
                ${esc(r.start)} - ${esc(r.end)} | ${esc(r.category)}
            </div>

            ${log?`<div class="completion-info">
                Completed ${esc(new Date(log.completedAt).toLocaleString())}
            </div>`:""}
        </div>

        <button class="secondary danger"
            onclick="archiveRoutine('${r.id}')">Archive</button>
    </div>`;
}

function changeRoutineDate(value,type){
    if(type==="habit") habitDate=value;
    else routineDate=value;
    render();
}

function routineView(type){
    const date=type==="habit"?habitDate:routineDate;

    const items=dailyRoutines(date)
        .filter(r=>r.type===type)
        .sort((a,b)=>a.start.localeCompare(b.start));

    const completed=items.filter(r=>routineCompleted(r,date)).length;
    const percent=items.length?Math.round(completed/items.length*100):0;

    return `<div class="card">
        <h3>${type==="habit"?"Habit consistency":"Daily routine"}</h3>

        <input type="date" value="${date}"
            onchange="changeRoutineDate(this.value,'${type}')">

        <div class="stat">${percent}%</div>

        <p class="muted">${completed} of ${items.length} completed</p>

        <div class="progress discipline-progress">
            <span style="width:${percent}%"></span>
        </div>

        ${items.map(r=>routineItem(r,date)).join("")||"No activities scheduled."}
    </div>`+routineForm(type);
}

function disciplineMetrics(date){
    const tasks=data.tasks.filter(t=>t.date===date);
    const routines=dailyRoutines(date);
    const events=data.events.filter(e=>e.date===date);

    const total=tasks.length+routines.length+events.length;

    const completed=
        tasks.filter(t=>t.done &&
            (t.completedDate||t.date)<=date).length+
        routines.filter(r=>routineCompleted(r,date) &&
            data.routineLogs[routineKey(r.id,date)].completedDate<=date).length+
        events.filter(e=>e.done &&
            (e.completedDate||e.date)<=date).length;

    let timed=0;
    let punctual=0;

    tasks.forEach(t=>{
        if(t.done && t.completedAt && t.end){
            timed++;
            if(new Date(t.completedAt)<=new Date(t.date+"T"+t.end)){
                punctual++;
            }
        }
    });

    routines.forEach(r=>{
        const log=data.routineLogs[routineKey(r.id,date)];

        if(log){
            timed++;
            if(new Date(log.completedAt)<=new Date(date+"T"+r.end)){
                punctual++;
            }
        }
    });

    return {
        total,
        completed,
        score:total?Math.round(completed/total*100):0,
        punctuality:timed?Math.round(punctual/timed*100):null
    };
}

function disciplineDashboard(){
    const today=dateKey();
    const m=disciplineMetrics(today);
    const streak=activityStreaks();

    const timeline=[
        ...data.tasks.filter(t=>t.date===today).map(t=>({
            title:t.title,
            time:t.start||"23:59",
            end:t.end||"",
            category:t.category||"General",
            done:t.done,
            action:`toggleTask(${data.tasks.indexOf(t)})`
        })),

        ...dailyRoutines(today).map(r=>({
            title:r.title,
            time:r.start,
            end:r.end,
            category:r.category,
            done:routineCompleted(r,today),
            action:`toggleRoutine('${r.id}','${today}')`
        })),

        ...data.events.filter(e=>e.date===today).map(e=>({
            title:e.title,
            time:e.time,
            end:"",
            category:"Scheduled activity",
            done:e.done,
            action:`toggleEvent(${data.events.indexOf(e)})`
        }))
    ].sort((a,b)=>a.time.localeCompare(b.time));

    return `
    <div class="todje-new-hero">
    <div class="todje-ambient"></div>

    <div class="todje-hero-info">
        <small>PERSONAL WORKSPACE</small>
        <h1 id="todje-welcome">Welcome back</h1>
        <div id="todje-time">--:--:--</div>
        <p id="todje-date"></p>
    </div>

    <div class="todje-hero-progress">
        <div class="todje-progress-circle"
             style="--score:${m.total?m.score:0}%">
            <strong>${m.total?m.score:0}%</strong>
        </div>
        <span>Daily progress</span>
    </div>
</div>

    <div class="grid">
        ${card("Daily discipline",m.total?m.score+"%":"--")}
        ${card("Completed today",m.completed+"/"+m.total)}
        ${card("Punctuality",m.punctuality===null?"--":m.punctuality+"%")}
        ${card("Current streak",streak.current+" days")}
    </div>

    <div class="card">
        <div class="section-heading">
            <h3>Today's schedule</h3>
            <button class="primary" onclick="navigate('Tasks')">+ Task</button>
        </div>

        <div class="progress discipline-progress">
            <span style="width:${m.score}%"></span>
        </div>

        ${timeline.map(t=>`
            <div class="routine-item">
                <div class="timeline-time">${esc(t.time)}</div>

                <button class="routine-check ${t.done?"checked":""}"
                    onclick="${t.action}">
                    ${t.done?"&#10003;":""}
                </button>

                <div class="routine-details">
                    <strong class="${t.done?"finished":""}">
                        ${esc(t.title)}
                    </strong>
                    <div class="muted">
                        ${esc(t.category)}
                        ${t.end?" | Until "+esc(t.end):""}
                    </div>
                </div>
            </div>
        `).join("")||"Your schedule is empty. Create your first activity."}
    </div>

    ${activityHeatmap()}

    <div class="card">
        <h3>Quick actions</h3>
        <div class="quick-actions">
            ${["Journal","Daily Routine","Habit Tracker",
            "Focus Timer","Goals","Reports","Study Tracker"].map(p=>
                `<button class="secondary" onclick="navigate('${p}')">${p}</button>`
            ).join("")}
        </div>
    </div>`;
}

const previousActivityCount=activityCount;

activityCount=function(date){
    return previousActivityCount(date)+
        Object.values(data.routineLogs)
            .filter(log=>log.completedDate===date).length+
        data.focusSessions.filter(s=>s.date===date).length;
};

activityStreaks=function(){
    const dates=[
        ...data.tasks.filter(t=>t.done).map(t=>t.completedDate||t.date),
        ...data.events.filter(e=>e.done).map(e=>e.completedDate||e.date),
        ...data.journal.map(j=>j.date),
        ...data.study.map(s=>s.date),
        ...data.goals.filter(g=>g.done).map(g=>g.completedDate),
        ...Object.values(data.routineLogs).map(l=>l.completedDate),
        ...data.focusSessions.map(s=>s.date)
    ].filter(d=>d && d<=dateKey()).sort();

    let current=0,longest=0,running=0;

    if(!dates.length) return {current,longest};

    for(let d=new Date(dates[0]+"T12:00:00");
        dateKey(d)<=dateKey();d.setDate(d.getDate()+1)){

        running=activityCount(dateKey(d))?running+1:0;
        longest=Math.max(longest,running);
    }

    const d=new Date();
    if(!activityCount(dateKey(d))) d.setDate(d.getDate()-1);

    while(activityCount(dateKey(d))){
        current++;
        d.setDate(d.getDate()-1);
    }

    return {current,longest};
};

/* FOCUS TIMER */

function elapsedSeconds(){
    if(!data.timer) return 0;

    return data.timer.elapsed+
        (data.timer.startedAt?
        Math.max(0,Math.floor((Date.now()-data.timer.startedAt)/1000)):0);
}

function timerFormat(seconds){
    seconds=Math.max(0,Math.floor(Number(seconds)||0));
    if(!Number.isFinite(seconds)) seconds=0;

    return [
        Math.floor(seconds/3600),
        Math.floor(seconds/60)%60,
        seconds%60
    ].map(n=>String(n).padStart(2,"0")).join(":");
}

function focusTimer(){
    return `<div class="card focus-card">
        <h3>Focus session</h3>
        <p class="muted">Track time spent on any productive activity.</p>

        <div id="focus-clock" role="timer">${timerFormat(elapsedSeconds())}</div>
        <p class="muted">
            ${esc(tj(data.timer
                ?data.timer.startedAt?"Running":"Paused"
                :"Ready to focus"))}
        </p>

        ${data.timer?`
            <h3>${esc(data.timer.title)}</h3>
            <p>${esc(data.timer.category)}</p>

            <button class="primary" onclick="pauseFocus()">
                ${data.timer.startedAt?"Pause":"Resume"}
            </button>

            <button class="secondary" onclick="finishFocus()">Finish and save</button>

            <button class="secondary danger" onclick="cancelFocus()">${esc(tj("Cancel"))}</button>
        `:`
            <form onsubmit="startFocus(event)">
                <input name="title" placeholder="What are you working on?" required>

                <select name="category">
                    ${categories.map(c=>`<option>${esc(c)}</option>`).join("")}
                </select>

                <button class="primary">Start focus session</button>
            </form>
        `}
    </div>

    <div class="card">
        <h3>Focus history</h3>
        <p class="muted">
            ${esc(tj("Total focus time"))}:
            <strong>${timerFormat(data.focusSessions.reduce(
                (total,s)=>total+Math.max(0,Number(s.seconds)||0),0
            ))}</strong>
        </p>

        ${data.focusSessions.slice().reverse().map(s=>`
            <div class="item">
                <div>
                    <strong>${esc(s.title)}</strong>
                    <p class="muted">${esc(s.category)} | ${esc(s.date)}</p>
                </div>
                <strong>${timerFormat(s.seconds)}</strong>
            </div>
        `).join("")||"No focus sessions yet."}
    </div>`;
}

function startFocus(e){
    e.preventDefault();

    if(data.timer) return;

    const values=Object.fromEntries(new FormData(e.target));
    values.title=String(values.title||"").trim();

    if(!values.title){
        alert(tj("Please enter an activity name."));
        return;
    }

    data.timer={
        ...values,
        startedAt:Date.now(),
        elapsed:0
    };

    save();
    render();
}

function pauseFocus(){
    if(!data.timer) return;

    if(data.timer.startedAt){
        data.timer.elapsed=elapsedSeconds();
        data.timer.startedAt=null;
    }else{
        data.timer.startedAt=Date.now();
    }

    save();
    render();
}

function finishFocus(){
    if(!data.timer) return;

    const seconds=elapsedSeconds();

    if(seconds<1){
        alert("Start a session before saving.");
        return;
    }

    data.focusSessions.push({
        title:data.timer.title,
        category:data.timer.category,
        seconds,
        date:dateKey(),
        completedAt:new Date().toISOString()
    });

    data.timer=null;
    save();
    render();
}

function cancelFocus(){
    if(!confirm("Discard this focus session?")) return;

    data.timer=null;
    save();
    render();
}

setInterval(()=>{
    const clock=document.getElementById("focus-clock");
    if(clock) clock.textContent=timerFormat(elapsedSeconds());
},1000);

/* CUSTOM CATEGORIES AND BACKUP */

function addCategory(e){
    e.preventDefault();

    const name=e.target.elements.category.value.trim();

    if(!name || categories.some(c=>c.toLowerCase()===name.toLowerCase())){
        alert("Enter a new category name.");
        return;
    }

    categories.push(name);
    data.customCategories.push(name);

    save();
    render();
}

const oldSettings=settings;

settings=function(){
    return oldSettings()+`
    <div class="card">
        <h3>Custom categories</h3>

        <form onsubmit="addCategory(event)">
            <input name="category" placeholder="New category" maxlength="60" required>
            <button class="primary">Add category</button>
        </form>

        <div class="task-meta">
            ${categories.map(c=>`<span>${esc(c)}</span>`).join("")}
        </div>
    </div>`;
};

const oldCalendar=calendar;

calendar=function(){
    const items=dailyRoutines(selectedDate);

    return oldCalendar()+`
        <div class="card">
            <h3>Daily routines and habits</h3>

            ${items.map(r=>routineItem(r,selectedDate)).join("")||
            "No routines scheduled."}
        </div>

        <div class="card">
            <h3>Focus sessions</h3>

            ${data.focusSessions.filter(s=>s.date===selectedDate).map(s=>`
                <div class="item">
                    ${esc(s.title)}
                    <strong>${timerFormat(s.seconds)}</strong>
                </div>
            `).join("")||"No focus sessions."}
        </div>`;
};

const oldReportSummary=reportSummary;

reportSummary=function(){
    oldReportSummary();

    const period=document.getElementById("period").value;
    const today=dateKey();
    const week=new Date();
    week.setDate(week.getDate()-6);

    function matches(d){
        if(d>today) return false;
        if(period==="all") return true;
        if(period==="daily") return d===today;
        if(period==="weekly") return d>=dateKey(week);
        if(period==="monthly") return d.startsWith(today.slice(0,7));
        return d.startsWith(today.slice(0,4));
    }

    const focus=data.focusSessions.filter(s=>matches(s.date));
    const hours=focus.reduce((a,b)=>a+b.seconds,0)/3600;

    const completedRoutines=Object.values(data.routineLogs)
        .filter(l=>matches(l.completedDate)).length;

    document.getElementById("report-summary").innerHTML+=`
        <h3>Personal discipline</h3>
        <div class="grid">
            ${card("Focus hours",hours.toFixed(1))}
            ${card("Routines completed",completedRoutines)}
            ${card("Focus sessions",focus.length)}
        </div>

        <h3>Time by category</h3>

        ${categories.map(c=>{
            const seconds=focus.filter(s=>s.category===c)
                .reduce((a,b)=>a+b.seconds,0);

            return seconds?`<div class="item">
                ${esc(c)}
                <strong>${timerFormat(seconds)}</strong>
            </div>`:"";
        }).join("")}`;
};

render=function(){
    const views={
        "Dashboard":disciplineDashboard,
        "Calendar":calendar,
        "Journal":journal,
        "Tasks":tasks,
        "Daily Routine":()=>routineView("routine"),
        "Habit Tracker":()=>routineView("habit"),
        "Focus Timer":focusTimer,
        "Study Tracker":study,
        "Goals":goals,
        "Reports":reports,
        "Settings":settings
    };

    document.getElementById("content").innerHTML=views[current]();

    if(current==="Reports") reportSummary();
};

save();
navigate("Dashboard");


/* SIMPLIFIED ACTIVITY MANAGEMENT */

const renderWithCategories = render;

render = function(){
    renderWithCategories();

    document.querySelectorAll('select[name="category"]').forEach(select=>{
        const parent = select.parentElement;

        if(parent.tagName === "DIV" &&
           parent.querySelectorAll("input,select,textarea").length === 1){
            parent.remove();
        }else{
            const label = select.previousElementSibling;

            if(label && label.tagName === "LABEL"){
                label.remove();
            }

            select.remove();
        }
    });

    document.querySelectorAll(".task-meta span").forEach(span=>{
        if(categories.includes(span.textContent.trim()) ||
           span.textContent.trim()==="General"){
            span.remove();
        }
    });
};

const settingsWithoutCategories = oldSettings;

settings = function(){
    return settingsWithoutCategories();
};

routineItem = function(r,date){
    const done = routineCompleted(r,date);
    const log = data.routineLogs[routineKey(r.id,date)];

    return `<div class="routine-item">
        <button class="routine-check ${done?"checked":""}"
            onclick="toggleRoutine('${r.id}','${date}')">
            ${done?"&#10003;":""}
        </button>

        <div class="routine-details">
            <strong class="${done?"finished":""}">
                ${esc(r.title)}
            </strong>
            <div class="muted">
                ${esc(r.start)} - ${esc(r.end)}
            </div>
            ${log?`<div class="completion-info">
                Completed ${esc(new Date(log.completedAt).toLocaleString())}
            </div>`:""}
        </div>

        <button class="secondary danger"
            onclick="archiveRoutine('${r.id}')">Archive</button>
    </div>`;
};

const dashboardBeforeSimplification = disciplineDashboard;

disciplineDashboard = function(){
    return dashboardBeforeSimplification().replace(
        /<div class="muted">\s*(General|Scheduled activity|undefined)\s*/g,
        '<div class="muted">'
    );
};

const reportBeforeSimplification = reportSummary;

reportSummary = function(){
    reportBeforeSimplification();

    const container = document.getElementById("report-summary");

    const heading = [...container.querySelectorAll("h3")]
        .find(h=>h.textContent==="Time by category");

    if(heading){
        while(heading.nextSibling){
            heading.nextSibling.remove();
        }
        heading.remove();
    }
};

render();


/* UNIFIED ACTIVITY MANAGEMENT */

modules.splice(0,modules.length,
    "Dashboard","Calendar","Activities",
    "Journal","Goals","Reports","Settings"
);

let activityTab = "All activities";

function changeActivityTab(tab){
    activityTab=tab;
    render();
}

function unifiedActivities(){
    const tabs=[
        "All activities","Recurring","Focus Timer","Learning"
    ];

    const navigation=`<div class="activity-tabs">
        ${tabs.map(t=>`
            <button class="${activityTab===t?"active":""}"
                onclick="changeActivityTab('${t}')">
                ${t}
            </button>
        `).join("")}
    </div>`;

    if(activityTab==="Focus Timer"){
        return navigation+focusTimer();
    }

    if(activityTab==="Learning"){
        return navigation+study();
    }

    const t=editingTask>=0?data.tasks[editingTask]:{};

    return navigation+`
    <div class="card">
        <h3>${editingTask>=0?"Edit activity":"Create activity"}</h3>

        <form onsubmit="saveUnifiedActivity(event)">
            <label>Activity name</label>
            <input name="title" value="${esc(t.title)}"
                placeholder="What do you want to accomplish?" required>

            <label>Description (optional)</label>
            <textarea name="description"
                placeholder="Additional details">${esc(t.description)}</textarea>

            <div class="form-grid">
                <div>
                    <label>Start date</label>
                    <input name="date" type="date"
                        value="${esc(t.date||dateKey())}" required>
                </div>

                <div>
                    <label>Repeat</label>
                    <select name="repeat" ${editingTask>=0?"disabled":""}>
                        <option>Once</option>
                        <option>Every day</option>
                        <option>Weekdays</option>
                        <option>Weekends</option>
                    </select>
                </div>

                <div>
                    <label>Start time</label>
                    <input name="start" type="time"
                        value="${esc(t.start||"08:00")}"
                        onchange="updateDuration(this.form)" required>
                </div>

                <div>
                    <label>Completion deadline</label>
                    <input name="end" type="time"
                        value="${esc(t.end||"09:00")}"
                        onchange="updateDuration(this.form)" required>
                </div>

                <div>
                    <label>Expected duration</label>
                    <input id="expected-duration" readonly
                        value="${durationText(t.start||"08:00",t.end||"09:00")}">
                </div>

                <div>
                    <label>Priority</label>
                    <select name="priority">
                        ${["Medium","High","Low"].map(p=>`
                            <option ${t.priority===p?"selected":""}>${p}</option>
                        `).join("")}
                    </select>
                </div>
            </div>

            <button class="primary">Save activity</button>

            ${editingTask>=0?`
                <button type="button" class="secondary"
                    onclick="cancelTaskEdit()">${esc(tj("Cancel"))}</button>`:""}
        </form>
    </div>

    ${activityTab==="All activities"?`
        <div class="card">
            <h3>One-time activities</h3>
            ${data.tasks.map((t,i)=>taskItem(t,i)).join("")
                ||"No activities yet."}
        </div>`:""}

    <div class="card">
        <h3>Recurring activities</h3>

        <input type="date" value="${routineDate}"
            onchange="changeRoutineDate(this.value,'routine')">

        ${dailyRoutines(routineDate)
            .sort((a,b)=>a.start.localeCompare(b.start))
            .map(r=>routineItem(r,routineDate)).join("")
            ||"No recurring activities scheduled for this date."}
    </div>`;
}

function saveUnifiedActivity(e){
    e.preventDefault();

    const v=Object.fromEntries(new FormData(e.target));

    if(v.end<=v.start){
        alert("Completion deadline must be after start time.");
        return;
    }

    if(editingTask>=0){
        data.tasks[editingTask]={
            ...data.tasks[editingTask],...v
        };
        editingTask=-1;
    }else if(v.repeat==="Once"){
        data.tasks.push({
            ...v,
            done:false,
            createdAt:new Date().toISOString()
        });
    }else{
        data.routines.push({
            ...v,
            id:crypto.randomUUID(),
            type:"routine",
            createdDate:v.date
        });
    }

    save();
    render();
}

const navigationBeforeUnified=navigate;

navigate=function(page){
    if(page==="Tasks"){
        page="Activities";
        activityTab="All activities";
    }

    if(page==="Daily Routine"||page==="Habit Tracker"){
        page="Activities";
        activityTab="Recurring";
    }

    if(page==="Focus Timer"){
        page="Activities";
        activityTab="Focus Timer";
    }

    if(page==="Study Tracker"){
        page="Activities";
        activityTab="Learning";
    }

    navigationBeforeUnified(page);
};

const renderBeforeUnified=render;

render=function(){
    if(current==="Activities"){
        document.getElementById("content").innerHTML=
            unifiedActivities();
    }else{
        renderBeforeUnified();
    }

    document.querySelectorAll('select[name="category"]')
        .forEach(select=>{
            const label=select.previousElementSibling;
            if(label&&label.tagName==="LABEL") label.remove();
            select.remove();
        });

    document.querySelectorAll(".task-meta span").forEach(span=>{
        if(categories.includes(span.textContent.trim())||
            span.textContent.trim()==="General"){
            span.remove();
        }
    });

    if(current==="Dashboard"){
        const quick=document.querySelector(".quick-actions");

        if(quick){
            quick.innerHTML=`
                <button class="secondary"
                    onclick="navigate('Activities')">${esc(tj("Activities"))}</button>
                <button class="secondary"
                    onclick="navigate('Journal')">Journal</button>
                <button class="secondary"
                    onclick="navigate('Focus Timer')">Focus Timer</button>
                <button class="secondary"
                    onclick="navigate('Reports')">Reports</button>
            `;
        }
    }
};

editTask=function(i){
    editingTask=i;
    activityTab="All activities";
    navigate("Activities");
    window.scrollTo(0,0);
};

navigate("Dashboard");


/* FINAL DAILY PLANNER */

let dailyTab = "Today";
let dailyFormOpen = false;

function nextDay(){
    const d = new Date();
    d.setDate(d.getDate()+1);
    return dateKey(d);
}

function dailyDate(){
    return dailyTab==="Tomorrow" ? nextDay() : dateKey();
}

function dailyActivities(date){
    return [
        ...data.tasks.filter(t=>t.date===date).map(t=>({
            title:t.title,
            start:t.start||"",
            end:t.end||"",
            done:!!t.done,
            recurring:false,
            action:`toggleTask(${data.tasks.indexOf(t)})`
        })),
        ...dailyRoutines(date).map(r=>({
            title:r.title,
            start:r.start||"",
            end:r.end||"",
            done:routineCompleted(r,date),
            recurring:true,
            action:`toggleRoutine('${r.id}','${date}')`
        }))
    ].sort((a,b)=>a.start.localeCompare(b.start));
}

function dailyPercentage(date){
    const items=dailyActivities(date);

    return items.length
        ? Math.round(items.filter(a=>a.done).length/items.length*100)
        : 0;
}

function percentageColor(p){
    if(p===0) return "#ebedf0";
    if(p<=25) return "#9be9a8";
    if(p<=50) return "#40c463";
    if(p<=75) return "#30a14e";
    if(p<100) return "#216e39";
    return "#064e3b";
}

function setDailyTab(tab){
    dailyTab=tab;
    dailyFormOpen=false;
    render();
}

function openDailyForm(){
    dailyFormOpen=!dailyFormOpen;
    render();
}

function dailyActivityForm(){
    return `<div class="card">
        <h3>Create activity</h3>

        <form onsubmit="createDailyActivity(event)">
            <label>Activity name</label>
            <input name="title"
                placeholder="What will you do?" required>

            <div class="form-grid">
                <div>
                    <label>Start time</label>
                    <input name="start" type="time" required>
                </div>
                <div>
                    <label>Deadline</label>
                    <input name="end" type="time" required>
                </div>
            </div>

            <label>Repeat</label>
            <select name="repeat">
                ${dailyTab!=="Recurring"?"<option>Once</option>":""}
                <option>Every day</option>
                <option>Weekdays</option>
                <option>Weekends</option>
            </select>

            <label>Description (optional)</label>
            <textarea name="description"></textarea>

            <button class="primary">Save activity</button>
        </form>
    </div>`;
}

function createDailyActivity(e){
    e.preventDefault();

    const v=Object.fromEntries(new FormData(e.target));

    if(v.end<=v.start){
        alert("Deadline must be after the start time.");
        return;
    }

    if(v.repeat==="Once"){
        data.tasks.push({
            ...v,
            date:dailyDate(),
            done:false,
            priority:"Medium",
            createdAt:new Date().toISOString()
        });
    }else{
        data.routines.push({
            ...v,
            id:crypto.randomUUID(),
            type:"routine",
            createdDate:dailyDate()
        });
    }

    dailyFormOpen=false;
    save();
    render();
}

unifiedActivities=function(){
    const date=dailyDate();
    const items=dailyActivities(date);
    const completed=items.filter(a=>a.done).length;
    const percent=dailyPercentage(date);

    const tabs=`<div class="activity-tabs">
        ${["Today","Tomorrow","Recurring"].map(t=>`
            <button class="${dailyTab===t?"active":""}"
                onclick="setDailyTab('${t}')">${t}</button>
        `).join("")}
    </div>`;

    if(dailyTab==="Recurring"){
        return tabs+`
            <div class="card">
                <div class="planner-heading">
                    <h3>Recurring activities</h3>
                    <button class="primary"
                        onclick="openDailyForm()">+ Add</button>
                </div>

                ${data.routines.filter(r=>!r.archivedDate)
                    .map(r=>`
                    <div class="planner-row">
                        <div class="planner-details">
                            <strong>${esc(r.title)}</strong>
                            <small>${esc(r.start)} - ${esc(r.end)}
                                | ${esc(r.repeat)}</small>
                        </div>
                        <button class="secondary"
                            onclick="archiveRoutine('${r.id}')">
                            Archive
                        </button>
                    </div>
                `).join("")||"No recurring activities yet."}
            </div>
            ${dailyFormOpen?dailyActivityForm():""}`;
    }

    return tabs+`
        <div class="card planner-summary">
            <div>
                <small>DAILY DISCIPLINE</small>
                <h2>${dailyTab==="Today"?
                    "Today's activities":"Tomorrow's plan"}</h2>
                <p>${new Date(date+"T12:00:00")
                    .toLocaleDateString(TodjeI18n.locale(),{
                        weekday:"long",
                        month:"long",
                        day:"numeric",
                        year:"numeric"
                    })}</p>
                <span>${completed} of ${items.length} completed</span>
            </div>

            <div class="planner-ring"
                style="--percent:${percent}%;
                       --ring-color:${percentageColor(percent)}">
                <div>${percent}%</div>
            </div>
        </div>

        <div class="card">
            <div class="planner-heading">
                <h3>Daily schedule</h3>
                <button class="primary"
                    onclick="openDailyForm()">${esc(tj("+ Activity"))}</button>
            </div>

            ${items.map(a=>`
                <div class="planner-row ${a.done?"is-done":""}">
                    <div class="planner-details">
                        <strong>${esc(a.title)}</strong>
                        <small>${esc(a.start)} - ${esc(a.end)}
                            ${a.recurring?" | Recurring":""}
                        </small>
                    </div>

                    <button class="planner-check
                        ${a.done?"checked":""}"
                        aria-label="${a.done?"Reopen":"Complete"}"
                        aria-pressed="${!!a.done}"
                        ${dailyTab==="Tomorrow"?"disabled":""}
                        onclick="${a.action}">
                        ${a.done?"&#10003;":""}
                    </button>
                </div>
            `).join("")||`
                <div class="planner-empty">
                    No activities planned for this day.
                </div>`}
        </div>

        ${dailyFormOpen?dailyActivityForm():""}

        ${dailyTab==="Today"?`
            <button class="secondary tomorrow-button"
                onclick="setDailyTab('Tomorrow')">
                Prepare tomorrow's activities &rarr;
            </button>`:""}
    `;
};

navigate("Activities");


/* PERCENTAGE HEATMAP */

activityHeatmap=function(){
    const year=activityYear;
    const first=new Date(year,0,1);
    const offset=(first.getDay()+6)%7;

    const total=Math.round(
        (new Date(year+1,0,1)-first)/86400000
    );

    let cells="";

    for(let i=0;i<offset;i++){
        cells+=`<span></span>`;
    }

    for(let i=0;i<total;i++){
        const d=new Date(year,0,i+1);
        const key=dateKey(d);
        const p=dailyPercentage(key);

        cells+=`<button class="percentage-cell"
            style="background:${percentageColor(p)}"
            title="${key}: ${p}%"
            aria-label="${key}: ${p}% completed"
            onclick="openActivityDay('${key}')">
        </button>`;
    }

    return `<div class="card">
        <div class="planner-heading">
            <h3>Annual discipline</h3>
            <div>
                <button class="secondary"
                    onclick="activityYear--;render()">&#8249;</button>
                <strong>${year}</strong>
                <button class="secondary"
                    onclick="activityYear++;render()">&#8250;</button>
            </div>
        </div>

        <div class="percentage-heatmap">${cells}</div>

        <div class="percentage-legend">
            ${[0,25,50,75,99,100].map(p=>`
                <span>
                    <i style="background:${percentageColor(p)}"></i>
                    ${p}%
                </span>
            `).join("")}
        </div>
    </div>`;
};

render();


/* SMART ACTIVITY SCHEDULING */

function calculateActivityEnd(form){
    const h=Number(form.elements.hour.value);
    const m=Number(form.elements.minute.value);
    const duration=Number(form.elements.duration.value);
    const total=h*60+m+duration;

    const format=n=>String(n).padStart(2,"0");

    form.elements.start.value=
        format(h)+":"+format(m);

    form.elements.end.value=
        format(Math.floor(total/60)%24)+":"+format(total%60);

    form.querySelector(".smart-deadline").textContent=
        form.elements.end.value+
        (total>=1440?" (next day)":"");
}

function chooseDuration(button,minutes){
    const form=button.closest("form");

    form.elements.duration.value=minutes;

    form.querySelectorAll(".duration-option")
        .forEach(b=>b.classList.remove("selected"));

    button.classList.add("selected");

    calculateActivityEnd(form);
}

dailyActivityForm=function(){
    return `<div class="card smart-form">
        <div class="planner-heading">
            <h3>New activity</h3>
            <button class="secondary"
                onclick="openDailyForm()">Close</button>
        </div>

        <form onsubmit="submitSmartActivity(event)"
            onchange="calculateActivityEnd(this)">

            <label>Activity name</label>
            <input name="title"
                placeholder="What will you do?" required>

            <label>Start time</label>

            <div class="smart-time">
                <select name="hour">
                    ${Array.from({length:24},(_,i)=>
                        `<option ${i===8?"selected":""}>
                        ${String(i).padStart(2,"0")}</option>`
                    ).join("")}
                </select>

                <strong>:</strong>

                <select name="minute">
                    ${Array.from({length:60},(_,i)=>
                        `<option>${String(i).padStart(2,"0")}
                        </option>`
                    ).join("")}
                </select>
            </div>

            <label>Duration</label>

            <div class="duration-options">
                ${[[15,"15 min"],[30,"30 min"],
                   [45,"45 min"],[60,"1 hour"],
                   [120,"2 hours"],[180,"3 hours"]]
                    .map(([n,label])=>`
                    <button type="button"
                        class="duration-option ${n===60?"selected":""}"
                        onclick="chooseDuration(this,${n})">
                        ${label}
                    </button>`).join("")}
            </div>

            <label>Custom duration (minutes)</label>
            <input type="number" name="duration"
                min="1" max="1439" value="60" required
                oninput="calculateActivityEnd(this.form)">

            <input type="hidden" name="start" value="08:00">
            <input type="hidden" name="end" value="09:00">

            <div class="deadline-preview">
                <small>Completion deadline</small>
                <strong class="smart-deadline">09:00</strong>
            </div>

            <label>Repeat</label>
            <select name="repeat">
                ${dailyTab!=="Recurring"?"<option>Once</option>":""}
                <option>Every day</option>
                <option>Weekdays</option>
                <option>Weekends</option>
            </select>

            <label>Notes (optional)</label>
            <textarea name="description"></textarea>

            <button class="primary smart-save">
                Save activity
            </button>
        </form>
    </div>`;
};

function submitSmartActivity(e){
    e.preventDefault();

    calculateActivityEnd(e.target);

    if(e.target.elements.end.value<=
       e.target.elements.start.value){
        alert("Please choose a duration ending on the same day.");
        return;
    }

    createDailyActivity(e);
}

render();


/* RESPONSIVE ACTIVITY CREATION */

dailyActivityForm=function(){
    return "";
};

function closeActivityModal(){
    const modal=document.getElementById("activity-modal");
    if(modal) modal.remove();

    document.body.classList.remove("modal-open");
    dailyFormOpen=false;
}

function updateModalDuration(form){
    const start=form.elements.start.value;
    const end=form.elements.end.value;

    const output=form.querySelector(".modal-duration");

    if(!start||!end){
        output.textContent="Select your time";
        return;
    }

    const minutes=t=>{
        const [h,m]=t.split(":").map(Number);
        return h*60+m;
    };

    const duration=minutes(end)-minutes(start);

    output.textContent=duration>0
        ? `${Math.floor(duration/60)}h ${duration%60}min`
        : "End time must be after start time";
}

openDailyForm=function(){
    closeActivityModal();

    const modal=document.createElement("div");
    modal.id="activity-modal";
    modal.className="activity-overlay";

    const dateLabel=new Date(dailyDate()+"T12:00:00")
        .toLocaleDateString(TodjeI18n.locale(),{
            weekday:"long",
            month:"short",
            day:"numeric"
        });

    modal.innerHTML=`
        <section class="activity-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title">

            <div class="sheet-handle"></div>

            <div class="modal-header">
                <h2 id="modal-title">New activity</h2>
                <button type="button" class="modal-close"
                    aria-label="Close"
                    onclick="closeActivityModal()">
                    &times;
                </button>
            </div>

            <form onsubmit="saveModalActivity(event)">

                <input class="activity-name"
                    name="title"
                    placeholder="Activity name"
                    aria-label="Activity name"
                    required>

                <div class="modal-fields">

                    <div class="modal-field">
                        <span>Scheduled for</span>
                        <strong>${dateLabel}</strong>
                    </div>

                    <div class="modal-field">
                        <label for="modal-start">Starts</label>
                        <input id="modal-start"
                            name="start" type="time"
                            value="08:00" required
                            oninput="updateModalDuration(this.form)">
                    </div>

                    <div class="modal-field">
                        <label for="modal-end">Ends</label>
                        <input id="modal-end"
                            name="end" type="time"
                            value="09:00" required
                            oninput="updateModalDuration(this.form)">
                    </div>

                    <div class="duration-line">
                        Duration
                        <strong class="modal-duration">
                            1h 0min
                        </strong>
                    </div>

                    <div class="modal-field">
                        <label for="modal-repeat">Repeat</label>
                        <select id="modal-repeat" name="repeat">
                            ${dailyTab!=="Recurring"?
                                '<option value="Once">Never</option>':""}
                            <option>Every day</option>
                            <option>Weekdays</option>
                            <option>Weekends</option>
                        </select>
                    </div>

                </div>

                <details class="modal-notes">
                    <summary>Add notes</summary>
                    <textarea name="description"
                        placeholder="Optional notes"></textarea>
                </details>

                <button class="primary modal-save">
                    Create activity
                </button>

            </form>
        </section>`;

    document.body.appendChild(modal);
    document.body.classList.add("modal-open");

    modal.addEventListener("click",e=>{
        if(e.target===modal) closeActivityModal();
    });
};

function saveModalActivity(e){
    e.preventDefault();

    const form=e.target;

    if(!form.elements.title.value.trim()){
        form.elements.title.focus();
        return;
    }

    if(form.elements.end.value<=form.elements.start.value){
        alert("End time must be after start time.");
        return;
    }

    createDailyActivity(e);
    closeActivityModal();
}

document.addEventListener("keydown",e=>{
    if(e.key==="Escape") closeActivityModal();
});

render();


/* TODJ APPLICATION STRUCTURE */

modules.splice(0,modules.length,
    "Dashboard",
    "Activities",
    "Calendar",
    "Journal",
    "Goals",
    "Settings"
);

let journalTab="Reflections";

function changeJournalTab(tab){
    journalTab=tab;
    render();
}

const originalTodjJournal=journal;

journal=function(){
    return `
        <div class="todj-page-heading">
            <h2>${esc(tj("Personal journal"))}</h2>
            <p>${esc(tj("Reflect, understand and improve."))}</p>
        </div>

        <div class="todj-tabs">
            ${["Reflections","Reports"].map(t=>`
                <button
                    class="${journalTab===t?"active":""}"
                    onclick="changeJournalTab('${t}')">
                    ${t}
                </button>
            `).join("")}
        </div>

        ${journalTab==="Reflections"
            ?originalTodjJournal():reports()}
    `;
};

const todjPreviousNavigate=navigate;

navigate=function(page){
    if(page==="Reports"){
        journalTab="Reports";
        page="Journal";
    }

    todjPreviousNavigate(page);
};

const todjPreviousRender=render;

render=function(){
    todjPreviousRender();

    if(current==="Journal"&&journalTab==="Reports"){
        reportSummary();
    }

    if(current!=="Activities"){
        document.querySelectorAll(
            'button[onclick*="openDailyForm"],'+
            'button[onclick*="appleAddActivity"]'
        ).forEach(b=>b.remove());
    }

    if(current==="Dashboard"){
        document.querySelectorAll(".quick-actions")
            .forEach(el=>el.remove());
    }
};

navigate("Dashboard");


/* TODJ GOAL MANAGEMENT */

let goalFormVisible=false;

function goalProgress(g){
    return g.done?100:Math.max(0,Math.min(100,
        Number(g.progress)||0));
}

function showGoalForm(){
    goalFormVisible=!goalFormVisible;
    render();
}

function createTodjGoal(e){
    e.preventDefault();

    const v=Object.fromEntries(new FormData(e.target));

    v.title=String(v.title||"").trim();
    if(!v.title) return;

    data.goals.push({
        ...v,
        progress:0,
        done:false,
        createdAt:new Date().toISOString()
    });

    goalFormVisible=false;
    save();
    render();
}

function updateTodjGoal(index,value){
    const g=data.goals[index];

    if(!g || !Number.isFinite(Number(value))) return;

    g.progress=Math.max(0,Math.min(100,Number(value)));
    g.done=g.progress===100;

    if(g.done){
        g.completedDate=g.completedDate||dateKey();
        g.completedAt=g.completedAt||new Date().toISOString();
    }else{
        delete g.completedDate;
        delete g.completedAt;
    }

    save();
    render();
}

function deleteTodjGoal(index){
    if(!confirm("Delete this goal?")) return;

    data.goals.splice(index,1);
    save();
    render();
}

goals=function(){
    const total=data.goals.length;
    const achieved=data.goals.filter(g=>g.done).length;

    const average=total?Math.round(
        data.goals.reduce((s,g)=>s+goalProgress(g),0)/total
    ):0;

    return `
        <div class="todj-page-heading">
            <h2>${esc(tj("My goals"))}</h2>
            <p>${esc(tj("Turn ambitions into achievements."))}</p>
        </div>

        <div class="goal-statistics">
            ${[
                ["Active",total-achieved],
                ["Achieved",achieved],
                ["Progress",average+"%"]
            ].map(([label,value])=>`
                <div class="goal-stat">
                    <small>${esc(tj(label))}</small>
                    <strong>${value}</strong>
                </div>
            `).join("")}
        </div>

        <div class="planner-heading">
            <h3>${esc(tj("Your ambitions"))}</h3>
            <button class="primary"
                onclick="showGoalForm()">${esc(tj("+ New goal"))}</button>
        </div>

        ${goalFormVisible?`
            <div class="card">
                <form onsubmit="createTodjGoal(event)">
                    <label>${esc(tj("Goal name"))}</label>
                    <input name="title" required
                        placeholder="What do you want to achieve?">

                    <label>${esc(tj("Target date"))}</label>
                    <input name="date" type="date" required>

                    <label>${esc(tj("Why is this important?"))}</label>
                    <textarea name="description"></textarea>

                    <button class="primary">${esc(tj("Create goal"))}</button>
                </form>
            </div>
        `:""}

        <div class="todj-goals">
            ${data.goals.map((g,i)=>`
                <div class="card todj-goal">
                    <div class="planner-heading">
                        <span class="goal-status">
                            ${esc(tj(g.done?"Achieved":"In progress"))}
                        </span>

                        <button class="goal-delete"
                            onclick="deleteTodjGoal(${i})">
                            ${esc(tj("Delete"))}
                        </button>
                    </div>

                    <h3>${esc(g.title)}</h3>

                    <p class="muted">
                        Target: ${esc(g.date||"Not specified")}
                    </p>

                    <p>${esc(g.description||"")}</p>

                    <div class="planner-heading">
                        <small>${esc(tj("Progress"))}</small>
                        <strong>${goalProgress(g)}%</strong>
                    </div>

                    <div class="goal-progress">
                        <div style="width:${goalProgress(g)}%;
                            background:${g.done?"#216e39":"#2563eb"}">
                        </div>
                    </div>

                    <input type="range" min="0" max="100"
                        step="1" value="${goalProgress(g)}"
                        aria-label="Goal progress"
                        onchange="updateTodjGoal(${i},this.value)">

                    <button class="secondary"
                        onclick="updateTodjGoal(${i},
                            ${g.done?0:100})">
                        ${g.done?"Reopen goal":"Mark as achieved"}
                    </button>
                </div>
            `).join("")||`
                <div class="card planner-empty">
                    Create your first goal.
                </div>
            `}
        </div>
    `;
};

render();


/* TODJ SIDEBAR BRAND */

const todjSidebar=document.getElementById("sidebar");

if(todjSidebar){
    const brand=document.createElement("div");
    brand.className="todj-brand";

    brand.innerHTML=`
        <img src="assets/images/todj.png" alt="Todj">
        <strong>Todj</strong>
    `;

    const oldBrand=todjSidebar.querySelector(
        ".brand,.logo,h1,h2"
    );

    if(oldBrand){
        oldBrand.replaceWith(brand);
    }else{
        todjSidebar.prepend(brand);
    }
}


/* TODJ FINAL ACTIVITY MANAGEMENT */

function todjDayItems(date){
    return [
        ...data.tasks.map((t,i)=>({
            ...t,index:i,kind:"task"
        })).filter(t=>t.date===date),

        ...dailyRoutines(date).map(r=>({
            ...r,kind:"routine",
            done:routineCompleted(r,date)
        })),

        ...data.events.map((e,i)=>({
            ...e,index:i,kind:"event"
        })).filter(e=>e.date===date)
    ].sort((a,b)=>
        (a.start||"23:59").localeCompare(b.start||"23:59")
    );
}

dailyPercentage=function(date){
    const items=todjDayItems(date);
    return items.length
        ?Math.floor(items.filter(t=>t.done).length/items.length*100)
        :0;
};

function todjEditActivity(kind,id){
    const item=kind==="task"
        ?data.tasks[id]
        :kind==="event"
        ?data.events[id]
        :data.routines.find(r=>r.id===id);

    if(!item)return;

    closeActivityModal();

    const modal=document.createElement("div");
    modal.id="activity-modal";
    modal.className="activity-overlay";

    modal.innerHTML=`
        <section class="activity-modal" role="dialog"
            aria-modal="true">

            <div class="planner-heading">
                <h2>Edit activity</h2>
                <button type="button" class="secondary"
                    onclick="closeActivityModal()">Close</button>
            </div>

            <form id="todj-edit-form">
                <label>Activity name</label>
                <input name="title" required
                    value="${esc(item.title)}">

                ${kind!=="routine"?`
                    <label>Scheduled date</label>
                    <input type="date" name="date"
                        value="${esc(item.date||dateKey())}"
                        required>
                `:""}

                <div class="form-grid">
                    <div>
                        <label>Start time</label>
                        <input type="time" name="start"
                            value="${esc(item.start||"08:00")}">
                    </div>

                    <div>
                        <label>End time</label>
                        <input type="time" name="end"
                            value="${esc(item.end||"09:00")}">
                    </div>
                </div>

                ${kind==="routine"?`
                    <label>Repeat</label>
                    <select name="repeat">
                        ${["Every day","Weekdays","Weekends"]
                        .map(v=>`
                            <option ${item.repeat===v
                                ?"selected":""}>${v}</option>
                        `).join("")}
                    </select>
                `:""}

                <label>Notes</label>
                <textarea name="description">${
                    esc(item.description||"")
                }</textarea>

                <button class="primary" type="submit">
                    ${esc(tj("Save changes"))}
                </button>
            </form>
        </section>
    `;

    document.body.appendChild(modal);
    document.body.classList.add("modal-open");

    modal.querySelector("form").onsubmit=function(e){
        e.preventDefault();

        const v=Object.fromEntries(new FormData(e.target));

        if(!v.title.trim())return;

        if(v.start&&v.end&&v.end<=v.start){
            alert("End time must be after start time.");
            return;
        }

        Object.assign(item,v);
        save();
        closeActivityModal();
        render();
    };
}

function todjDeleteActivity(kind,id){
    if(!confirm("Remove this activity?"))return;

    if(kind==="task"){
        data.tasks.splice(id,1);
    }else if(kind==="event"){
        data.events.splice(id,1);
    }else{
        const r=data.routines.find(r=>r.id===id);
        if(r)r.archivedDate=dateKey();
    }

    save();
    render();
}

function todjActivityRow(t,date,editable=true){
    const id=t.kind==="routine"
        ?JSON.stringify(t.id)
        :t.index;

    const toggle=t.kind==="routine"
        ?`toggleRoutine(${id},'${date}')`
        :t.kind==="event"
        ?`toggleEvent(${id})`
        :`toggleTask(${id})`;

    return `
        <div class="todj-activity-row">
            <input type="checkbox" aria-label="Toggle activity completion"
                ${t.done?"checked":""}
                ${!editable||date>dateKey()?"disabled":""}
                onclick='${toggle}'>

            <div class="todj-activity-info">
                <strong>${esc(t.title)}</strong>
                <small>
                    ${esc(t.start||"")}
                    ${t.end?" - "+esc(t.end):""}
                    ${t.kind==="routine"?" Â· Recurring":""}
                </small>
                ${t.description?`
                    <p>${esc(t.description)}</p>
                `:""}
            </div>

            ${editable?`
                <button class="todj-action"
                    onclick='todjEditActivity("${t.kind}",${id})'>
                    ${esc(tj("Edit"))}
                </button>

                <button class="todj-action danger"
                    onclick='todjDeleteActivity("${t.kind}",${id})'>
                    ${esc(tj(t.kind==="routine"?"Archive":"Delete"))}
                </button>
            `:""}
        </div>
    `;
}

unifiedActivities=function(){
    const date=dailyDate();

    const items=dailyTab==="Recurring"
        ?data.routines.filter(r=>!r.archivedDate)
            .map(r=>({
                ...r,kind:"routine",
                done:routineCompleted(r,dateKey())
            }))
        :todjDayItems(date);

    const percentage=dailyPercentage(date);

    return `
        <div class="planner-heading">
            <div>
                <h2>${esc(tj("Activities"))}</h2>
                <p class="muted">${esc(tj("Plan your time. Stay consistent."))}</p>
            </div>

            <button class="primary" onclick="openDailyForm()">
                ${esc(tj("+ Activity"))}
            </button>
        </div>

        <div class="activity-tabs">
            ${["Today","Tomorrow","Recurring"].map(tab=>`
                <button class="${dailyTab===tab?"active":""}"
                    onclick="setDailyTab('${esc(tj(tab))}')">
                    ${esc(tj(tab))}
                </button>
            `).join("")}
        </div>

        ${dailyTab!=="Recurring"?`
            <div class="card todj-day-summary">
                <div>
                    <small>${esc(tj("Daily completion"))}</small>
                    <h2>${percentage}%</h2>
                    <p>${items.filter(t=>t.done).length}
                        of ${items.length} completed</p>
                </div>

                <div class="goal-progress">
                    <div style="width:${percentage}%;
                        background:#2563eb"></div>
                </div>
            </div>
        `:""}

        <div class="card">
            <h3>${dailyTab==="Recurring"
                ?tj("Recurring activities"):tj("Daily schedule")}</h3>

            ${items.map(t=>todjActivityRow(t,date)).join("")
                ||('<p class="planner-empty">'+esc(tj("No activities planned."))+'</p>')}
        </div>
    `;
};

/* TODJ FINAL CALENDAR */

calendar=function(){
    const year=calendarDate.getFullYear();
    const month=calendarDate.getMonth();

    const first=new Date(year,month,1);
    const offset=(first.getDay()+6)%7;
    const count=new Date(year,month+1,0).getDate();

    let cells="";

    for(let i=0;i<offset;i++){
        cells+='<div class="todj-calendar-blank"></div>';
    }

    for(let day=1;day<=count;day++){
        const key=dateKey(new Date(year,month,day));
        const items=todjDayItems(key);
        const p=dailyPercentage(key);

        cells+=`
            <button class="todj-calendar-day
                ${key===selectedDate?"selected":""}"
                onclick="selectDate('${key}')">

                <strong>${day}</strong>

                <span style="background:${percentageColor(p)}">
                    ${items.length?p+"%":"-"}
                </span>
            </button>
        `;
    }

    const selected=todjDayItems(selectedDate);

    return `
        <div class="card">
            <div class="planner-heading">
                <button class="secondary"
                    aria-label="Previous month" onclick="moveMonth(-1)">&#8249;</button>

                <h3>${first.toLocaleDateString(TodjeI18n.locale(),{
                    month:"long",year:"numeric"
                })}</h3>

                <button class="secondary"
                    aria-label="Next month" onclick="moveMonth(1)">&#8250;</button>
            </div>

            <div class="todj-calendar-grid">
                ${["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]
                    .map(d=>`<small>${esc(tj(d))}</small>`).join("")}

                ${cells}
            </div>
        </div>

        <div class="card">
            <h3>${esc(selectedDate)}</h3>
            <p>${dailyPercentage(selectedDate)}% completed</p>

            ${selected.map(t=>
                todjActivityRow(t,selectedDate,false)
            ).join("")||("<p>"+esc(tj("No activities recorded."))+"</p>")}
        </div>

        ${activityHeatmap()}
    `;
};

navigate("Activities");


/* TODJ CLEAN CALENDAR */

calendar=function(){
    const year=calendarDate.getFullYear();
    const month=calendarDate.getMonth();
    const first=new Date(year,month,1);
    const offset=(first.getDay()+6)%7;
    const count=new Date(year,month+1,0).getDate();

    let cells='<div></div>'.repeat(offset);

    for(let d=1;d<=count;d++){
        const key=dateKey(new Date(year,month,d));
        const items=todjDayItems(key);
        const p=dailyPercentage(key);

        cells+=`
            <button
                class="todj-clean-day
                ${key===selectedDate?"selected":""}"
                style="background:${percentageColor(p)};
                color:${p>50?"white":"#172b20"}"
                title="${items.filter(t=>t.done).length}
                    of ${items.length} completed"
                onclick="selectDate('${key}')">
                ${d}
            </button>
        `;
    }

    const items=todjDayItems(selectedDate);

    return `
        <div class="card">
            <div class="planner-heading">
                <button class="secondary"
                    aria-label="Previous month" onclick="moveMonth(-1)">&#8249;</button>

                <h3>${first.toLocaleDateString(TodjeI18n.locale(),{
                    month:"long",year:"numeric"
                })}</h3>

                <button class="secondary"
                    aria-label="Next month" onclick="moveMonth(1)">&#8250;</button>
            </div>

            <div class="todj-calendar-grid">
                ${["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]
                    .map(d=>`<small>${esc(tj(d))}</small>`).join("")}
                ${cells}
            </div>

            <div class="todj-calendar-legend">
                Less
                ${["#ebedf0","#9be9a8","#40c463",
                    "#30a14e","#216e39","#064e3b"]
                    .map(c=>`<span style="background:${c}"></span>`)
                    .join("")}
                More
            </div>
        </div>

        <div class="card">
            <h3>${new Date(selectedDate+"T12:00:00")
                .toLocaleDateString(TodjeI18n.locale(),{
                    weekday:"long",month:"long",day:"numeric"
                })}</h3>

            <p class="muted">
                ${items.filter(t=>t.done).length}
                of ${items.length} activities completed
            </p>

            ${items.map(t=>
                todjActivityRow(t,selectedDate,false)
            ).join("")||"<p>No activities recorded.</p>"}
        </div>

        ${activityHeatmap()}
    `;
};


/* TODJ PERSONAL PROFILE */

data.profile??={};

if(!modules.includes("Profile")){
    modules.splice(modules.indexOf("Settings"),0,"Profile");
}

function todjProfile(){
    const p=data.profile;

    return `
        <div class="card todj-profile">
            <div class="todj-profile-header">
                ${p.photo&&/^data:image\/(png|jpeg|webp);base64,/.test(p.photo)
                    ?`<img src="${esc(p.photo)}" class="todj-avatar">`
                    :`<div class="todj-avatar initials">
                        ${esc((p.name||"T").charAt(0).toUpperCase())}
                    </div>`}

                <h2>${esc(p.name||"My profile")}</h2>
                <p>${esc(p.occupation||"Personal workspace")}</p>

                <label class="secondary todj-photo-button">
                    Change photo
                    <input type="file"
                        accept="image/png,image/jpeg,image/webp"
                        hidden onchange="todjProfilePhoto(this)">
                </label>
            </div>

            <form onsubmit="saveTodjProfile(event)">
                <div class="form-grid">
                    <div>
                        <label>Full name</label>
                        <input name="name" required
                            value="${esc(p.name||"")}">
                    </div>

                    <div>
                        <label>Email</label>
                        <input name="email" type="email"
                            value="${esc(p.email||"")}">
                    </div>

                    <div>
                        <label>Occupation</label>
                        <input name="occupation"
                            value="${esc(p.occupation||"")}">
                    </div>

                    <div>
                        <label>Location</label>
                        <input name="location"
                            value="${esc(p.location||"")}">
                    </div>
                </div>

                <label>Personal vision</label>
                <textarea name="vision" rows="5">${
                    esc(p.vision||"")
                }</textarea>

                <button class="primary">Save profile</button>
            </form>
        </div>
    `;
}

function saveTodjProfile(e){
    e.preventDefault();

    Object.assign(data.profile,
        Object.fromEntries(new FormData(e.target)));

    save();
    render();
}

function todjProfilePhoto(input){
    const file=input.files[0];
    if(!file)return;

    if(!["image/png","image/jpeg","image/webp"].includes(file.type)){
        alert("Choose a PNG, JPEG or WebP image.");
        return;
    }

    const reader=new FileReader();

    reader.onload=function(){
        const img=new Image();

        img.onload=function(){
            const canvas=document.createElement("canvas");
            canvas.width=300;
            canvas.height=300;

            const ctx=canvas.getContext("2d");
            const side=Math.min(img.width,img.height);

            ctx.drawImage(img,
                (img.width-side)/2,
                (img.height-side)/2,
                side,side,0,0,300,300);

            data.profile.photo=canvas.toDataURL("image/jpeg",0.85);
            save();
            render();
        };

        img.src=reader.result;
    };

    reader.readAsDataURL(file);
}

const todjRenderWithProfile=render;

render=function(){
    if(current==="Profile"){
        document.getElementById("content").innerHTML=todjProfile();
    }else{
        todjRenderWithProfile();
    }
};

save();
navigate("Profile");


/* TODJ JOURNAL SEARCH */

function todjJournalHistory(){
    return `
        <div class="card">
            <h3>Search journal</h3>

            <input type="search"
                placeholder="Search your reflections..."
                oninput="todjSearchJournal(this.value)">

            <div id="todj-journal-results"></div>
        </div>
    `;
}

function todjSearchJournal(query=""){
    const target=document.getElementById("todj-journal-results");
    if(!target)return;

    const entries=data.journal.map((j,i)=>({...j,index:i}))
        .filter(j=>[j.title,j.body,j.content,j.date]
            .map(v=>String(v||"").toLowerCase())
            .join(" ")
            .includes(String(query||"").trim().toLowerCase()))
        .sort((a,b)=>(b.date||"").localeCompare(a.date||""));

    target.innerHTML=`<p class="muted" role="status">
        ${entries.length} ${esc(tj("reflections found"))}
    </p>`+(entries.map(j=>`
        <div class="todj-journal-entry">
            <small>${esc(j.date||"")}</small>
            <h3>${esc(j.title||"Daily reflection")}</h3>
            <p>${esc(j.body||j.content||"")}</p>

            <button class="todj-action danger"
                onclick="todjDeleteJournal(${j.index})">
                ${esc(tj("Delete"))}
            </button>
        </div>
    `).join("")||"<p>No reflections found.</p>");
}

function todjDeleteJournal(index){
    if(!confirm("Delete this reflection?"))return;

    data.journal.splice(index,1);
    save();
    render();
}

const todjJournalBeforeSearch=journal;

journal=function(){
    return todjJournalBeforeSearch()+
        (journalTab==="Reflections"?todjJournalHistory():"");
};

const todjRenderBeforeSearch=render;

render=function(){
    todjRenderBeforeSearch();

    if(current==="Journal"&&journalTab==="Reflections"){
        todjSearchJournal();
    }
};


/* TODJ GOAL MILESTONES */

function todjAddMilestone(index){
    const title=prompt("Enter milestone name");

    if(!title||!title.trim())return;

    const goal=data.goals[index];

    goal.milestones??=[];
    goal.milestones.push({
        title:title.trim(),
        done:false
    });

    todjSyncMilestones(index);
}

function todjToggleMilestone(index,m){
    const milestone=data.goals[index].milestones[m];
    milestone.done=!milestone.done;

    todjSyncMilestones(index);
}

function todjSyncMilestones(index){
    const milestones=data.goals[index].milestones;

    const percentage=milestones.length
        ?Math.floor(milestones.filter(m=>m.done).length
            /milestones.length*100)
        :0;

    updateTodjGoal(index,percentage);
}

function todjDeleteMilestone(index,m){
    data.goals[index].milestones.splice(m,1);
    todjSyncMilestones(index);
}

const todjRenderBeforeMilestones=render;

render=function(){
    todjRenderBeforeMilestones();

    if(current!=="Goals")return;

    document.querySelectorAll(".todj-goal").forEach((el,i)=>{
        const goal=data.goals[i];
        if(!goal)return;

        goal.milestones??=[];

        const section=document.createElement("div");
        section.className="todj-milestones";

        section.innerHTML=`
            <div class="planner-heading">
                <strong>Milestones</strong>
                <button class="todj-action"
                    onclick="todjAddMilestone(${i})">
                    + Add
                </button>
            </div>

            ${goal.milestones.map((m,j)=>`
                <div class="todj-milestone">
                    <input type="checkbox"
                        ${m.done?"checked":""}
                        onchange="todjToggleMilestone(${i},${j})">

                    <span>${esc(m.title)}</span>

                    <button class="todj-action danger"
                        onclick="todjDeleteMilestone(${i},${j})">
                        &times;
                    </button>
                </div>
            `).join("")||"<p>No milestones yet.</p>"}
        `;

        if(goal.milestones.length){
            el.querySelectorAll('input[type="range"],button.secondary')
                .forEach(b=>b.remove());
        }

        el.appendChild(section);
    });
};

render();


/* TODJ PROFESSIONAL SIDEBAR */

const todjNavIcons={
    Dashboard:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',

    Activities:'<path d="m3 6 2 2 4-4M11 6h10M3 12l2 2 4-4M11 12h10M3 18l2 2 4-4M11 18h10"/>',

    Calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 15h2M14 15h2"/>',

    Journal:'<path d="M4 4h7a3 3 0 0 1 3 3v14a4 4 0 0 0-4-3H4zM14 7a3 3 0 0 1 3-3h4v14h-4a3 3 0 0 0-3 3"/>',

    Goals:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',

    Profile:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',

    Settings:'<path d="m10 3-1 3-3 1-3 3 2 2-1 4 3 3 3-1 2 3 3-1 1-3 4-1 1-4-3-2V6l-4-2-2 2z"/><circle cx="12" cy="12" r="3"/>'
};

function todjNavIcon(name){
    return `<svg viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.65"
        stroke-linecap="round"
        stroke-linejoin="round">
        ${todjNavIcons[name]||""}
    </svg>`;
}

function todjSidebarNavigation(){
    const nav=document.getElementById("navigation");
    if(!nav)return;

    const p=data.profile||{};

    const button=(name,avatar=false)=>`
        <button
            class="todj-nav-button ${current===name?"active":""}"
            onclick="navigate('${name}')"
            title="${name}"
            aria-label="${name}">

            <span class="todj-nav-icon">
                ${avatar&&p.photo&&/^data:image\/(png|jpeg|webp);base64,/.test(p.photo)
                    ?`<img src="${esc(p.photo)}" alt="">`
                    :todjNavIcon(name)}
            </span>

            <span class="todj-nav-label">
                ${name}
            </span>
        </button>
    `;

    nav.innerHTML=`
        <div class="todj-nav-main">
            <small class="todj-nav-section"></small>

            ${["Dashboard","Activities","Calendar",
                "Journal","Goals"].map(n=>button(n)).join("")}
        </div>

        <div class="todj-nav-bottom">
            ${button("Profile",true)}
            ${button("Settings")}
        </div>
    `;
}

const todjOldToggleMenu=toggleMenu;

toggleMenu=function(){
    if(window.innerWidth<=768){
        todjOldToggleMenu();
        return;
    }

    document.body.classList.toggle("todj-collapsed");

    localStorage.setItem("todjSidebarCollapsed",
        document.body.classList.contains("todj-collapsed")
            ?"1":"0");
};

const todjNavigationBeforeIcons=navigate;

navigate=function(page){
    todjNavigationBeforeIcons(page);
    todjSidebarNavigation();
};

const todjRenderBeforeIcons=render;

render=function(){
    todjRenderBeforeIcons();
    todjSidebarNavigation();
};

if(localStorage.getItem("todjSidebarCollapsed")==="1"){
    document.body.classList.add("todj-collapsed");
}

todjSidebarNavigation();


/* TODJ ACCOUNT NAVIGATION */

function todjAccountMenu(){
    const existing=document.getElementById("todj-account-menu");

    if(existing){
        existing.remove();
        return;
    }

    const menu=document.createElement("div");
    menu.id="todj-account-menu";

    menu.innerHTML=`
        <div class="todj-account-name">
            <strong>${esc(data.profile?.name||"My account")}</strong>
            <small>${esc(data.profile?.email||"Personal workspace")}</small>
        </div>

        <button onclick="todjAccountNavigate('Profile')">
            ${todjNavIcon("Profile")} My profile
        </button>

        <button onclick="todjAccountNavigate('Settings')">
            ${todjNavIcon("Settings")} Settings
        </button>

        <button onclick="todjAccountLock()">
            Lock workspace
        </button>

        <button class="account-logout"
            onclick="todjLogout()">
            Logout
        </button>
    `;

    document.body.appendChild(menu);
}

function todjAccountNavigate(page){
    document.getElementById("todj-account-menu")?.remove();
    navigate(page);
}

function todjAccountLock(){
    document.getElementById("todj-account-menu")?.remove();
    alert("Workspace security is not configured yet.");
}

function todjLogout(){
    document.getElementById("todj-account-menu")?.remove();
    alert("Login and logout will be enabled with authentication.");
}

const todjNavBeforeAccount=todjSidebarNavigation;

todjSidebarNavigation=function(){
    todjNavBeforeAccount();

    const bottom=document.querySelector(".todj-nav-bottom");

    if(bottom){
        const p=data.profile||{};

        bottom.innerHTML=`
            <button class="todj-nav-button"
                onclick="todjAccountMenu()"
                title="My account">

                <span class="todj-nav-icon">
                    ${p.photo&&/^data:image\/(png|jpeg|webp);base64,/.test(p.photo)
                        ?`<img src="${esc(p.photo)}" alt="">`
                        :todjNavIcon("Profile")}
                </span>

                <span class="todj-nav-label">
                    ${esc(p.name||"My account")}
                </span>
            </button>
        `;
    }
};

function todjInstallMenuToggle(){
    if(document.getElementById("todj-menu-toggle"))return;

    const button=document.createElement("button");

    button.id="todj-menu-toggle";
    button.title="Toggle sidebar";
    button.setAttribute("aria-label","Toggle sidebar");

    button.innerHTML=`
        <svg viewBox="0 0 24 24" fill="none"
            stroke="currentColor" stroke-width="1.7">
            <rect x="3" y="4" width="18" height="16" rx="2"/>
            <path d="M9 4v16"/>
        </svg>
    `;

    button.onclick=()=>toggleMenu();

    document.body.appendChild(button);
}

document.addEventListener("click",e=>{
    if(!e.target.closest("#todj-account-menu")&&
       !e.target.closest(".todj-nav-bottom")){
        document.getElementById("todj-account-menu")?.remove();
    }
});

todjSidebarNavigation();
todjInstallMenuToggle();


/* TODJE SIDEBAR CORRECTION */

function todjeFixBrand(){
    const brand=document.querySelector(".todj-brand");
    const toggle=document.getElementById("todj-menu-toggle");

    if(brand){
        const name=brand.querySelector("strong");
        if(name)name.textContent="Todje";

        if(toggle)brand.appendChild(toggle);
    }

    document.title="Todje";
}

todjeFixBrand();


todjLogout=function(){
    window.location.href="logout.php";
};

todjAccountLock=function(){
    window.location.href="logout.php";
};


/* TODJE PROFILE REFINEMENT */

let todjeEditingProfile=false;

function todjeEditProfile(){
    todjeEditingProfile=!todjeEditingProfile;
    render();
}

todjProfile=function(){
    const p=data.profile||{};

    const photo=p.photo&&
        /^data:image\/(png|jpeg|webp);base64,/.test(p.photo)
        ?`<img src="${esc(p.photo)}" class="todje-profile-avatar">`
        :`<div class="todje-profile-avatar initial">
            ${esc((p.name||"T").charAt(0).toUpperCase())}
        </div>`;

    return `
        <div class="todje-profile-container">

            <div class="card todje-profile-top">
                ${photo}

                <div class="todje-profile-identity">
                    <h2>${esc(p.name||"My profile")}</h2>
                    <p>${esc(p.occupation||"Personal workspace")}</p>
                </div>

                <button class="secondary"
                    onclick="todjeEditProfile()">
                    ${todjeEditingProfile?"Cancel":"Edit profile"}
                </button>
            </div>

            ${todjeEditingProfile?`
                <div class="card">
                    <h3>Edit personal information</h3>

                    <form onsubmit="todjeSaveProfile(event)">

                        <label class="secondary todje-upload">
                            Change photo
                            <input type="file"
                                accept="image/png,image/jpeg,image/webp"
                                hidden
                                onchange="todjProfilePhoto(this)">
                        </label>

                        <div class="form-grid">
                            ${[
                                ["name","Full name","text"],
                                ["email","Email","email"],
                                ["occupation","Occupation","text"],
                                ["location","Location","text"]
                            ].map(([key,label,type])=>`
                                <div>
                                    <label>${label}</label>
                                    <input name="${key}"
                                        type="${type}"
                                        value="${esc(p[key]||"")}">
                                </div>
                            `).join("")}
                        </div>

                        <label>Personal vision</label>
                        <textarea name="vision" rows="4">${
                            esc(p.vision||"")
                        }</textarea>

                        <button class="primary">
                            ${esc(tj("Save changes"))}
                        </button>
                    </form>
                </div>
            `:`
                <div class="card">
                    <h3>Personal information</h3>

                    <div class="todje-profile-fields">
                        ${[
                            ["Full name",p.name],
                            ["Email",p.email],
                            ["Occupation",p.occupation],
                            ["Location",p.location]
                        ].map(([label,value])=>`
                            <div>
                                <small>${esc(tj(label))}</small>
                                <strong>${esc(value||"Not specified")}</strong>
                            </div>
                        `).join("")}
                    </div>
                </div>

                <div class="card">
                    <h3>Personal vision</h3>
                    <p class="todje-vision">${
                        esc(p.vision||"No personal vision added yet.")
                    }</p>
                </div>
            `}
        </div>
    `;
};

function todjeSaveProfile(e){
    e.preventDefault();

    Object.assign(data.profile,
        Object.fromEntries(new FormData(e.target)));

    todjeEditingProfile=false;
    save();
    render();
}

navigate("Dashboard");


/* TODJE COMPACT SIDEBAR */

function todjeCompactSidebar(){
    const brand=document.querySelector(".todj-brand");
    const logo=brand?.querySelector("img");

    if(logo&&!logo.parentElement.classList.contains("todje-logo-button")){
        const button=document.createElement("button");

        button.className="todje-logo-button";
        button.title="Toggle sidebar";
        button.setAttribute("aria-label","Toggle sidebar");

        logo.parentNode.insertBefore(button,logo);
        button.appendChild(logo);

        button.onclick=()=>toggleMenu();
    }

    document.querySelectorAll(".todj-nav-section")
        .forEach(el=>el.remove());
}

todjeCompactSidebar();


/* TODJE REMOVE WORKSPACE LABEL */

const todjeNavWithoutLabel=todjSidebarNavigation;

todjSidebarNavigation=function(){
    todjeNavWithoutLabel();

    document.querySelectorAll("#sidebar .todj-nav-section")
        .forEach(el=>el.remove());
};

todjSidebarNavigation();


/* TODJE MINIMAL ACCOUNT MENU */

todjAccountMenu=function(){
    const existing=document.getElementById("todj-account-menu");

    if(existing){
        existing.remove();
        return;
    }

    const menu=document.createElement("div");
    menu.id="todj-account-menu";

    menu.innerHTML=`
        <button onclick="todjAccountNavigate('Profile')">
            ${todjNavIcon("Profile")} My profile
        </button>

        <button onclick="todjAccountNavigate('Settings')">
            ${todjNavIcon("Settings")} Settings
        </button>

        <button onclick="todjAccountLock()">
            <svg viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="1.7">
                <rect x="5" y="10" width="14" height="11" rx="2"/>
                <path d="M8 10V7a4 4 0 0 1 8 0v3"/>
            </svg>
            Lock workspace
        </button>

        <hr>

        <button class="account-logout" onclick="todjLogout()">
            <svg viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="1.7">
                <path d="M10 4H4v16h6M10 12h11M17 8l4 4-4 4"/>
            </svg>
            Log out
        </button>
    `;

    document.body.appendChild(menu);
};


/* TODJE EDITORIAL BANNER */

todjeAnimatedBanner=function(){
    if(current!=="Dashboard")return;

    const banner=document.querySelector(".todje-live-banner")
        ||document.querySelector(".todje-premium-banner")
        ||document.querySelector(".todje-motion-banner")
        ||document.querySelector("#content .hero-label")?.parentElement;

    if(!banner)return;

    banner.classList.remove(
        "todje-premium-banner",
        "todje-motion-banner",
        "todje-live-banner"
    );

    banner.classList.add("todje-editorial");

    banner.innerHTML=`
        <div class="todje-editorial-copy">
            <small>A MOMENT OF INSPIRATION</small>

            <h2 id="todje-live-quote">
                ${todjeLiveQuotes[todjeLiveIndex]}
            </h2>

            <span class="todje-signature">Todje</span>
        </div>

        <svg class="todje-flow-lines"
            viewBox="0 0 300 300"
            aria-hidden="true">

            ${Array.from({length:24},(_,i)=>`
                <path d="M${i*9} -30
                    Q${350+i*9} 50 ${130+i*9} 160
                    T${300+i*9} 330"
                    fill="none"
                    stroke="#2563eb"
                    stroke-width=".8"/>
            `).join("")}

        </svg>

        <div class="todje-editorial-progress"></div>
    `;
};

todjeAnimatedBanner();


/* TODJE LIVE PERSONAL OVERVIEW */

todjeAnimatedBanner=function(){
    if(current!=="Dashboard")return;

    const banner=document.querySelector(".todje-editorial,.todje-live-banner,.todje-premium-banner,.todje-motion-banner")
        ||document.querySelector("#content .hero-label")?.parentElement;

    if(!banner)return;

    banner.className="todje-command-center";

    const percent=dailyPercentage(dateKey());

    banner.innerHTML=`
        <div class="todje-live-info">
            <small>PERSONAL OVERVIEW</small>
            <h2 id="todje-greeting"></h2>
            <div id="todje-clock"></div>
            <p id="todje-current-date"></p>
        </div>

        <div class="todje-live-progress">
            <svg viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="55"
                    fill="none" stroke="#ffffff20"/>

                <circle cx="60" cy="60" r="44"
                    fill="none" stroke="#ffffff18"
                    stroke-width="6"/>

                <circle cx="60" cy="60" r="44"
                    fill="none" stroke="#60a5fa"
                    stroke-width="6"
                    stroke-linecap="round"
                    stroke-dasharray="${percent*2.765} 276.5"
                    transform="rotate(-90 60 60)"/>

                <g class="todje-orbit">
                    <circle cx="60" cy="5" r="3"
                        fill="#93c5fd"/>
                </g>

                <text x="60" y="67"
                    text-anchor="middle"
                    font-size="25"
                    fill="white">${percent}%</text>
            </svg>

            <span>Daily progress</span>
        </div>
    `;

    todjeUpdateClock();
};

function todjeUpdateClock(){
    const clock=document.getElementById("todje-clock");
    if(!clock)return;

    const now=new Date();
    const hour=now.getHours();

    clock.textContent=now.toLocaleTimeString("en-GB");

    document.getElementById("todje-greeting").textContent=
        hour<12?"Good morning.":
        hour<18?"Good afternoon.":"Good evening.";

    document.getElementById("todje-current-date").textContent=
        now.toLocaleDateString(TodjeI18n.locale()+"-u-ca-gregory",{
            weekday:"long",
            day:"numeric",
            month:"long",
            year:"numeric"
        });
}

setInterval(todjeUpdateClock,1000);

todjeAnimatedBanner();


/* TODJE LIVE PERSONAL OVERVIEW */

todjeAnimatedBanner=function(){
    if(current!=="Dashboard")return;

    const banner=document.querySelector(".todje-editorial,.todje-live-banner,.todje-premium-banner,.todje-motion-banner")
        ||document.querySelector("#content .hero-label")?.parentElement;

    if(!banner)return;

    banner.className="todje-command-center";

    const percent=dailyPercentage(dateKey());

    banner.innerHTML=`
        <div class="todje-live-info">
            <small>PERSONAL OVERVIEW</small>
            <h2 id="todje-greeting"></h2>
            <div id="todje-clock"></div>
            <p id="todje-current-date"></p>
        </div>

        <div class="todje-live-progress">
            <svg viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="55"
                    fill="none" stroke="#ffffff20"/>

                <circle cx="60" cy="60" r="44"
                    fill="none" stroke="#ffffff18"
                    stroke-width="6"/>

                <circle cx="60" cy="60" r="44"
                    fill="none" stroke="#60a5fa"
                    stroke-width="6"
                    stroke-linecap="round"
                    stroke-dasharray="${percent*2.765} 276.5"
                    transform="rotate(-90 60 60)"/>

                <g class="todje-orbit">
                    <circle cx="60" cy="5" r="3"
                        fill="#93c5fd"/>
                </g>

                <text x="60" y="67"
                    text-anchor="middle"
                    font-size="25"
                    fill="white">${percent}%</text>
            </svg>

            <span>Daily progress</span>
        </div>
    `;

    todjeUpdateClock();
};

function todjeUpdateClock(){
    const clock=document.getElementById("todje-clock");
    if(!clock)return;

    const now=new Date();
    const hour=now.getHours();

    clock.textContent=now.toLocaleTimeString("en-GB");

    document.getElementById("todje-greeting").textContent=
        hour<12?"Good morning.":
        hour<18?"Good afternoon.":"Good evening.";

    document.getElementById("todje-current-date").textContent=
        now.toLocaleDateString(TodjeI18n.locale()+"-u-ca-gregory",{
            weekday:"long",
            day:"numeric",
            month:"long",
            year:"numeric"
        });
}



todjeAnimatedBanner();


/* TODJE FINAL BANNER FIX */

(function(){

    function updateOverview(){
        const content=document.getElementById("content");
        if(!content || current!=="Dashboard")return;

        const banner=content.querySelector(
            ".todje-command-center,.todje-editorial,.todje-live-banner,.todje-premium-banner,.todje-motion-banner,.hero"
        ) || content.querySelector(".hero-label")?.parentElement;

        if(!banner)return;

        if(!banner.classList.contains("todje-final-overview")){

            banner.className="todje-final-overview";

            banner.innerHTML=`
                <div class="todje-overview-info">
                    <small>YOUR DAY</small>
                    <h2 id="final-greeting"></h2>
                    <div id="final-clock"></div>
                    <p id="final-date"></p>
                </div>

                <div class="todje-overview-ring">
                    <div class="todje-moving-ring"></div>
                    <div class="todje-ring-value">
                        <strong id="final-percent">0%</strong>
                        <small>Daily progress</small>
                    </div>
                </div>
            `;
        }

        const now=new Date();

        document.getElementById("final-clock").textContent=
            now.toLocaleTimeString("en-GB");

        document.getElementById("final-greeting").textContent=
            now.getHours()<12?"Good morning":
            now.getHours()<18?"Good afternoon":"Good evening";

        document.getElementById("final-date").textContent=
            now.toLocaleDateString(TodjeI18n.locale()+"-u-ca-gregory",{
                weekday:"long",
                day:"numeric",
                month:"long",
                year:"numeric"
            });

        const percent=dailyPercentage(dateKey());

        document.getElementById("final-percent").textContent=
            percent+"%";

        banner.style.setProperty("--progress",percent+"%");
    }

    todjeAnimatedBanner=updateOverview;

    const previousRender=render;

    render=function(){
        previousRender();
        updateOverview();
    };

    updateOverview();
    setInterval(updateOverview,1000);

})();



/* TODJE NATIVE LIVE DASHBOARD */

function todjeNativeClock(){
    const clock=document.getElementById("todje-time");
    if(!clock)return;

    const now=new Date();
    const hour=now.getHours();

    clock.textContent=now.toLocaleTimeString("en-GB");

    document.getElementById("todje-welcome").textContent=
        hour<12?"Good morning":
        hour<18?"Good afternoon":"Good evening";

    document.getElementById("todje-date").textContent=
        now.toLocaleDateString(TodjeI18n.locale()+"-u-ca-gregory",{
            weekday:"long",
            day:"numeric",
            month:"long",
            year:"numeric"
        });
}

setInterval(todjeNativeClock,1000);
todjeNativeClock();

/* TODJE MOBILE TOGGLE POSITION */

(function(){
    function positionMobileToggle(){
        const button=document.getElementById("todje-menu-toggle");
        const brand=document.querySelector(".todj-brand");

        if(!button)return;

        if(window.innerWidth<=768){
            document.body.appendChild(button);
        }else if(brand){
            brand.appendChild(button);
        }
    }

    window.addEventListener("resize",positionMobileToggle);
    positionMobileToggle();
})();


/* TODJE UNIFIED SETTINGS WINDOW */

(function(){

    let activeTab="General";
    let previousPage="Dashboard";

    const tabs=[
        ["General","settings"],
        ["Account","user-round"],
        ["Personalization","sliders"],
        ["Data controls","database"],
        ["Security","shield"]
    ];

    const icons={
        settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M5 19l3-3M16 8l3-3"/>',
        "user-round":'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
        sliders:'<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>',
        database:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/>',
        shield:'<path d="M12 2l9 4v6c0 5-5 9-9 10-4-1-9-5-9-10V6z"/>'
    };

    function icon(name){
        return `<svg viewBox="0 0 24 24"
            fill="none" stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round">
            ${icons[name]||""}
        </svg>`;
    }

    function settingRow(title,description,control){
        return `
            <div class="ts-row">
                <div class="ts-row-info">
                    <strong>${title}</strong>
                    <p>${description}</p>
                </div>
                ${control||""}
            </div>`;
    }

    function settingsContent(){

        const p=data.profile||{};

        if(activeTab==="Account"){
            return todjProfile();
        }

        if(activeTab==="General"){
            return `
                ${settingRow(
                    "Application",
                    "Your personal workspace",
                    '<span class="ts-value">Todje</span>'
                )}

                ${settingRow(
                    "Language",
                    "Interface language",
                    '<span class="ts-value">English</span>'
                )}

                ${settingRow(
                    "Time format",
                    "Dashboard clock",
                    '<span class="ts-value">24-hour</span>'
                )}

                ${settingRow(
                    "Storage",
                    "Personal records",
                    '<span class="ts-value">Local device</span>'
                )}
            `;
        }

        if(activeTab==="Personalization"){
            return `
                <form id="ts-vision-form">
                    <label class="ts-field-label">
                        Personal vision
                    </label>

                    <p class="ts-description">
                        Define the future you want to build.
                    </p>

                    <textarea name="vision"
                        rows="7">${esc(p.vision||"")}</textarea>

                    <div class="ts-actions">
                        <button class="ts-primary"
                            type="submit">${esc(tj("Save changes"))}</button>
                    </div>
                </form>
            `;
        }

        if(activeTab==="Data controls"){
            return `
                ${settingRow(
                    "Export data",
                    "Download a backup of your personal records.",
                    '<button class="ts-button" onclick="exportData()">Export</button>'
                )}

                <p class="ts-description">
                    Your information is currently stored on
                    this device. Keep regular backups.
                </p>
            `;
        }

        if(activeTab==="Security"){
            return `
                ${settingRow(
                    "Lock workspace",
                    "Sign in again to access your workspace.",
                    '<button class="ts-button" onclick="todjeSecureLogout()">Lock</button>'
                )}

                ${settingRow(
                    "Log out",
                    "End your current session.",
                    '<button class="ts-button ts-danger" onclick="todjeSecureLogout()">Log out</button>'
                )}
            `;
        }
    }

    function refreshSettings(){

        const modal=document.getElementById("todje-settings-window");
        if(!modal)return;

        modal.querySelector(".ts-navigation").innerHTML=
            tabs.map(([name,symbol])=>`
                <button type="button"
                    class="${activeTab===name?"active":""}"
                    data-tab="${name}">
                    ${icon(symbol)}
                    <span>${name}</span>
                </button>
            `).join("");

        modal.querySelector(".ts-heading").textContent=activeTab;

        modal.querySelector(".ts-content").innerHTML=
            settingsContent();

        modal.querySelectorAll("[data-tab]").forEach(button=>{
            button.onclick=()=>{
                activeTab=button.dataset.tab;
                refreshSettings();
            };
        });

        const form=modal.querySelector("#ts-vision-form");

        if(form){
            form.onsubmit=e=>{
                e.preventDefault();
                data.profile??={};
                data.profile.vision=form.elements.vision.value;
                save();

                const button=form.querySelector("button");
                button.textContent="Saved";

                setTimeout(()=>{
                    button.textContent="Save changes";
                },1500);
            };
        }
    }

    function closeSettings(){
        document.getElementById("todje-settings-window")?.remove();
        document.body.classList.remove("ts-open");
    }

    function openSettings(tab){

        activeTab=tab;

        document.getElementById("todj-account-menu")?.remove();
        document.querySelector(".todje-account-popup")?.remove();

        closeSettings();

        const overlay=document.createElement("div");

        overlay.id="todje-settings-window";

        overlay.innerHTML=`
            <section class="ts-window"
                role="dialog"
                aria-modal="true"
                aria-label="Settings">

                <header class="ts-header">
                    <h2>Settings</h2>

                    <button class="ts-close"
                        aria-label="Close settings">
                        <svg viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.8">
                            <path d="M6 6l12 12M18 6L6 18"/>
                        </svg>
                    </button>
                </header>

                <div class="ts-layout">
                    <nav class="ts-navigation"></nav>

                    <main class="ts-main">
                        <h3 class="ts-heading"></h3>
                        <div class="ts-content"></div>
                    </main>
                </div>

            </section>
        `;

        document.body.appendChild(overlay);
        document.body.classList.add("ts-open");

        overlay.querySelector(".ts-close").onclick=closeSettings;

        overlay.onclick=e=>{
            if(e.target===overlay)closeSettings();
        };

        refreshSettings();
        overlay.querySelector(".ts-close").focus();
    }

    const originalNavigate=navigate;

    navigate=function(page){

        if(page==="Profile"){
            openSettings("Account");
            return;
        }

        if(page==="Settings"){
            openSettings("General");
            return;
        }

        closeSettings();
        previousPage=page;

        return originalNavigate(page);
    };

    todjAccountNavigate=function(page){
        navigate(page);
    };

    const originalRender=render;

    render=function(){
        originalRender();
        refreshSettings();
    };

    document.addEventListener("keydown",e=>{
        if(e.key==="Escape")closeSettings();
    });

})();


/* TODJE PROFESSIONAL SETTINGS V2 */

(function(){

    let page="Settings";

    const groups=[
        ["My account",[
            ["Personal information","user"],
            ["Email address","mail"],
            ["Password","lock"],
            ["Switch account","users"]
        ]],
        ["Preferences",[
            ["Language","globe"],
            ["Appearance","moon"],
            ["Notifications","bell"],
            ["Time and calendar","calendar"]
        ]],
        ["Privacy & security",[
            ["Account security","shield"],
            ["My data","database"]
        ]],
        ["Support",[
            ["About Todje","info"]
        ]]
    ];

    const icons={
        user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
        mail:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m3 7 9 6 9-6"/>',
        lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4"/>',
        users:'<circle cx="9" cy="8" r="3"/><path d="M2 21v-2a7 7 0 0 1 14 0v2M17 5a3 3 0 0 1 0 6M22 21v-2a6 6 0 0 0-4-6"/>',
        globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
        moon:'<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/>',
        bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M10 21h4"/>',
        calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 2v6M17 2v6M3 11h18"/>',
        shield:'<path d="m12 2 9 4v6c0 5-5 9-9 10-4-1-9-5-9-10V6z"/>',
        database:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/>',
        info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
        logout:'<path d="M10 17l5-5-5-5M3 12h12M15 3h6v18h-6"/>',
        right:'<path d="m9 6 6 6-6 6"/>',
        back:'<path d="m15 6-6 6 6 6"/>',
        close:'<path d="m6 6 12 12M18 6 6 18"/>'
    };

    function icon(name){
        return `<svg viewBox="0 0 24 24"
        fill="none" stroke="currentColor"
        stroke-width="1.7"
        stroke-linecap="round"
        stroke-linejoin="round">
        ${icons[name]||""}</svg>`;
    }

    function row(title,symbol,value=""){
        return `<button class="sp-row"
            data-page="${esc(title)}">
            ${icon(symbol)}
            <span>${esc(title)}</span>
            <small>${esc(value)}</small>
            ${icon("right")}
        </button>`;
    }

    function home(){

        const p=data.profile||{};

        const photo=p.photo&&
            /^data:image\/(png|jpeg|webp);base64,/.test(p.photo)
            ?`<img src="${esc(p.photo)}">`
            :`<div class="sp-avatar">${esc((p.name||"T")[0].toUpperCase())}</div>`;

        return `
            <button class="sp-profile"
                data-page="Personal information">

                ${photo}

                <div>
                    <strong>${esc(p.name||"My profile")}</strong>
                    <small>Manage your profile</small>
                </div>

                ${icon("right")}
            </button>

            ${groups.map(([title,items])=>`
                <section class="sp-group">
                    <h3>${title}</h3>
                    <div class="sp-list">
                        ${items.map(([name,symbol])=>
                            row(name,symbol,
                                name==="Language"
                                ?localStorage.getItem("todje-language")||"English"
                                :"")
                        ).join("")}
                    </div>
                </section>
            `).join("")}

            <button class="sp-logout" data-page="Log out">
                ${icon("logout")} Log out
            </button>

            <footer>Todje</footer>
        `;
    }

    function choices(key,options,defaultValue){

        const selected=localStorage.getItem(key)||defaultValue;

        return options.map(option=>`
            <button class="sp-choice"
                data-choice="${esc(option)}"
                data-key="${key}">
                <span>${esc(option)}</span>
                <span class="sp-radio
                    ${selected===option?"selected":""}">
                </span>
            </button>
        `).join("");
    }

    function content(){

        const p=data.profile||{};

        switch(page){

            case "Settings":
                return home();

            case "Personal information":
                return todjProfile();

            case "Password":
                return `
                    <div class="sp-detail">
                        <h3>Change password</h3>
                        <p>Protect your Todje account.</p>

                        <form class="todje-password-form"
                              onsubmit="todjeChangePassword(event)">

                            <label>Current password</label>
                            <input type="password"
                                   name="current"
                                   autocomplete="current-password"
                                   required>

                            <label>New password</label>
                            <input type="password"
                                   name="new"
                                   autocomplete="new-password"
                                   minlength="12"
                                   required>

                            <label>Confirm new password</label>
                            <input type="password"
                                   name="confirm"
                                   autocomplete="new-password"
                                   minlength="12"
                                   required>

                            <small>Use at least 12 characters.</small>

                            <p id="todje-password-status"
                               role="status"></p>

                            <button class="sp-action"
                                    type="submit">
                                Update password
                            </button>
                        </form>
                    </div>`;

            case "Email address":
                return `
                    <div class="sp-detail">
                        <label>Profile email address</label>
                        <p>${esc(p.email||"Not provided")}</p>
                        <button data-page="Personal information"
                            class="sp-action">Edit profile</button>
                        <small>This is your profile email, not your login credentials.</small>
                    </div>`;

            case "Language":
                return choices(
                    "todje-language",
                    ["English","Français","العربية"],
                    "English"
                )+`<p class="sp-note">Your language preference is saved.
                    Full application translation is not yet available.</p>`;

            case "Time and calendar":
                return `
                    <div class="sp-group">
                        <h3>Time format</h3>
                        <div class="sp-list">
                            ${choices("todje-time-format",
                                ["24-hour","12-hour"],"24-hour")}
                        </div>
                    </div>

                    <div class="sp-detail">
                        <h3>Current time zone</h3>
                        <p>${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)}</p>
                        <small>Automatically detected from your device.</small>
                    </div>`;

            case "Notifications":
    return `
        <div class="sp-detail">
            <h3>Notifications</h3>

            <div style="
                display:flex;
                align-items:center;
                gap:14px;
                padding:18px 0;
            ">
                <div style="flex:1;min-width:0;">
                    <div style="
                        font-size:15px;
                        font-weight:600;
                    ">Activity notifications</div>

                    <div style="
                        font-size:12px;
                        opacity:.65;
                        margin-top:5px;
                    ">Enable activity alerts on this device</div>
                </div>

                <label style="
                    position:relative;
                    display:inline-block;
                    width:48px;
                    height:28px;
                    flex-shrink:0;
                    margin:0;
                ">
                    <input type="checkbox"
                        id="todje-notification-switch"
                        class="todje-modern-switch"
                        aria-label="Activity notifications"
                        disabled
                        onchange="todjeToggleDeviceNotifications(this)">

                    <span class="todje-switch-track"></span>
                </label>
            </div>

            <p class="sp-note" style="
                border-top:1px solid rgba(128,128,128,.18);
                padding-top:16px;
                line-height:1.6;
            ">
                Receive notifications when your scheduled
                activities start, even when TODJE is closed.
            </p>
        </div>`;

case "Appearance":
    return choices(
        "todje-appearance",
        ["Light","Dark"],
        "Light"
    );

            case "My data":
                return `
                    <div class="sp-detail">
                        <h3>Your data</h3>
                        <p>Manage and protect your personal records.</p>

                        <button class="sp-row"
                                onclick="exportData()">
                            Download my data
                            <span>&rsaquo;</span>
                        </button>

                        <button class="sp-row"
                                onclick="todjeRestoreBackup()">
                            Restore backup
                            <span>&rsaquo;</span>
                        </button>

                        <p class="sp-note">
                            Your records are synchronized with
                            the Todje database.
                        </p>
                    </div>`;

case "Account security":
                setTimeout(todjeLoadSecurity, 0);
                return `
                    <div class="sp-detail">
                        <div id="todje-security-info">
                            Loading...
                        </div>

                        <button class="sp-row"
                                data-page="Password">
                            Change password
                            <span>&rsaquo;</span>
                        </button>

                        <button class="sp-row"
                                data-page="Manage sessions">
                            Manage sessions
                            <span>&rsaquo;</span>
                        </button>

                        <button class="sp-row"
                                data-page="Security history">
                            Security history
                            <span>&rsaquo;</span>
                        </button>
                    </div>`;

            case "Manage sessions":
                setTimeout(todjeLoadSecurity, 0);
                return `
                    <div class="sp-detail">
                        <div id="todje-security-info">
                            Loading...
                        </div>
                        <button class="sp-action"
                                onclick="todjeRevokeSessions()">
                            Sign out of other devices
                        </button>
                    </div>`;

            case "Security history":
                setTimeout(todjeLoadHistory, 0);
                return `
                    <div class="sp-detail">
                        <div id="todje-security-history">
                            Loading...
                        </div>
                    </div>`;

case "About Todje":
                return `
                    <div class="sp-about">
                        <img src="assets/icons/icon-192.png">
                        <h2>Todje</h2>
                        <p>Your personal workspace.</p>
                        <p>Discipline today. Excellence tomorrow.</p>
                    </div>`;

            case "Log out":
                return `
                    <div class="sp-detail">
                        <h3>Log out of Todje?</h3>
                        <p>You will need to sign in again.</p>
                        <button class="sp-action sp-red"
                            onclick="todjeSecureLogout()">
                            Log out
                        </button>
                        <button class="sp-action"
                            data-page="Settings">${esc(tj("Cancel"))}</button>
                    </div>`;

            case "Switch account":
    return `
        <div class="sp-detail">
            <h3>${esc(tj("Switch account"))}</h3>
            <p>${esc(tj("Sign in to another Todje account."))}</p>

            <button class="sp-action"
                onclick="todjeSecureLogout('login')">
                ${esc(tj("Use another account"))}
            </button>

            <button class="sp-action"
                onclick="todjeSecureLogout('register')">
                ${esc(tj("Create a new account"))}
            </button>
        </div>`;

default:
                return `<p class="sp-note">
                    This feature is not yet available.
                </p>`;
        }
    }

    function close(){
        document.getElementById("sp-settings")?.remove();
        document.body.classList.remove("sp-open");
    }

    function refresh(){

        const modal=document.getElementById("sp-settings");
        if(!modal)return;

        modal.querySelector(".sp-title").textContent=page;

        modal.querySelector(".sp-back").innerHTML=
            icon(page==="Settings"?"close":"back");

        modal.querySelector(".sp-body").innerHTML=content();

        modal.querySelector(".sp-body").scrollTop=0;

        modal.querySelectorAll("[data-page]").forEach(button=>{
            button.onclick=()=>{
                page=button.dataset.page;
                refresh();
            };
        });

        modal.querySelectorAll("[data-choice]").forEach(button=>{
            button.onclick=()=>{
                localStorage.setItem(
                    button.dataset.key,
                    button.dataset.choice
                );
                refresh();
            };
        });
    }

    function open(target){

        close();

        document.getElementById("todje-settings-window")?.remove();
        document.getElementById("todj-account-menu")?.remove();
        document.querySelector(".todje-account-popup")?.remove();

        document.body.classList.remove("ts-open");

        page=target;

        const modal=document.createElement("div");
        modal.id="sp-settings";

        modal.innerHTML=`
            <section class="sp-window"
                role="dialog" aria-modal="true"
                aria-label="Settings">
                <header class="sp-header">
                    <button class="sp-back"
                        aria-label="Back"></button>
                    <strong class="sp-title"></strong>
                    <button class="sp-close"
                        aria-label="Close">${icon("close")}</button>
                </header>
                <div class="sp-body"></div>
            </section>`;

        document.body.appendChild(modal);
        document.body.classList.add("sp-open");

        modal.querySelector(".sp-back").onclick=()=>{
            if(page==="Settings")close();
            else{
                page="Settings";
                refresh();
            }
        };

        modal.querySelector(".sp-close").onclick=close;

        modal.onclick=e=>{
            if(e.target===modal)close();
        };

        refresh();
        modal.querySelector(".sp-back").focus();
    }

    const oldNavigate=navigate;

    navigate=function(target){

        if(target==="Settings"){
            open("Settings");
            return;
        }

        if(target==="Profile"){
            open("Personal information");
            return;
        }

        close();
        return oldNavigate(target);
    };

    todjAccountNavigate=function(target){
        navigate(target);
    };

    const oldRender=render;

    render=function(){
        oldRender();
        refresh();
    };

    document.addEventListener("keydown",e=>{
        if(e.key==="Escape")close();
    });

})();


/* TODJE WORKING PREFERENCES */

const todjeTranslations={
    "Settings":["Parametres","الإعدادات"],
    "My account":["Mon compte","حسابي"],
    "Personal information":["Informations personnelles","المعلومات الشخصية"],
    "Email address":["Adresse e-mail","البريد الإلكتروني"],
    "Password":["Mot de passe","كلمة المرور"],
    "Switch account":["Changer de compte","تبديل الحساب"],
    "Preferences":["Preferences","التفضيلات"],
    "Language":["Langue","اللغة"],
    "Appearance":["Apparence","المظهر"],
    "Notifications":["Notifications","الإشعارات"],
    "Time and calendar":["Heure et calendrier","الوقت والتقويم"],
    "Privacy & security":["Confidentialite et securite","الخصوصية والأمان"],
    "Account security":["Securite du compte","أمان الحساب"],
    "My data":["Mes donnees","بياناتي"],
    "Support":["Assistance","الدعم"],
    "About Todje":["A propos de Todje","حول Todje"],
    "Log out":["Deconnexion","تسجيل الخروج"],
    "Manage your profile":["Gerer votre profil","إدارة ملفك الشخصي"],
    "Light":["Clair","فاتح"],
    "Dark":["Sombre","داكن"],
    "System":["Systeme","النظام"],
    "Time format":["Format horaire","تنسيق الوقت"],
    "Dashboard":["Tableau de bord","لوحة التحكم"],
    "Activities":["Activites","الأنشطة"],
    "Calendar":["Calendrier","التقويم"],
    "Journal":["Journal","اليوميات"],
    "Goals":["Objectifs","الأهداف"],
    "Profile":["Profil","الملف الشخصي"],
    "Good morning":["Bonjour","صباح الخير"],
    "Good afternoon":["Bon apres-midi","مساء الخير"],
    "Good evening":["Bonsoir","مساء الخير"]
};

function todjeLocale(){

    const language=localStorage.getItem("todje-language");

    return language==="Français"?"fr-FR":
           language==="العربية"?"ar":"en-GB";
}

function todjeTranslate(value){

    const locale=todjeLocale();
    const entry=todjeTranslations[value];

    if(!entry)return value;

    return locale==="fr-FR"?entry[0]:
           locale==="ar"?entry[1]:value;
}

function todjeApplyPreferences(){

    const locale=todjeLocale();

    document.documentElement.lang=locale.split("-")[0];

    const appearance=
        localStorage.getItem("todje-appearance")||"Light";

    const dark=appearance==="Dark"||
        (appearance==="System"&&
        matchMedia("(prefers-color-scheme: dark)").matches);

    document.documentElement.classList.toggle(
        "todje-dark",dark
    );

    const settings=document.getElementById("sp-settings");

    if(settings){

        settings.dir=locale==="ar"?"rtl":"ltr";

        const walker=document.createTreeWalker(
            settings,NodeFilter.SHOW_TEXT
        );

        let node;

        while(node=walker.nextNode()){

            const value=node.nodeValue.trim();

            if(todjeTranslations[value]){
                node.nodeValue=todjeTranslate(value);
            }
        }
    }
}

todjeNativeClock=function(){

    const now=new Date();
    const locale=todjeLocale();

    const clock=document.getElementById("todje-time");
    const welcome=document.getElementById("todje-welcome");
    const date=document.getElementById("todje-date");

    if(clock){
        clock.textContent=now.toLocaleTimeString(locale,{
            hour:"2-digit",
            minute:"2-digit",
            second:"2-digit",
            hour12:localStorage.getItem("todje-time-format")
                ==="12-hour"
        });
    }

    if(welcome){
        welcome.textContent=todjeTranslate(
            now.getHours()<12?"Good morning":
            now.getHours()<18?"Good afternoon":
            "Good evening"
        );
    }

    if(date){
        date.textContent=now.toLocaleDateString(locale,{
            weekday:"long",
            day:"numeric",
            month:"long",
            year:"numeric"
        });
    }
};

async function todjeEnableNotifications(){

    if(!("Notification" in window)){
        alert("Notifications are not supported on this device.");
        return;
    }

    const permission=await Notification.requestPermission();

    alert("Notification permission: "+permission);
}

function todjeTestNotification(){

    if(!("Notification" in window)||
        Notification.permission!=="granted"){
        alert("Enable notifications first.");
        return;
    }

    try{
        new Notification("Todje",{
            body:"Your notifications are working.",
            icon:"assets/icons/icon-192.png"
        });
    }catch(error){
        alert("This device requires service-worker notifications.");
    }
}

document.addEventListener("click",e=>{

    if(e.target.closest("[data-choice], [data-page], .sp-back")){
        setTimeout(todjeApplyPreferences,0);
    }
});

const todjeSettingsObserver=new MutationObserver(()=>{
    const modal=document.getElementById("sp-settings");

    if(modal&&!modal.dataset.preferencesReady){
        modal.dataset.preferencesReady="true";
        todjeApplyPreferences();
    }
});

todjeSettingsObserver.observe(document.body,{
    childList:true
});

matchMedia("(prefers-color-scheme: dark)")
    .addEventListener("change",todjeApplyPreferences);

todjeApplyPreferences();
todjeNativeClock();



/* TODJE PREMIUM OVERVIEW V3 */

percentageColor=function(p){

    if(p<=0)return "var(--heat-zero)";
    if(p<=25)return "var(--heat-one)";
    if(p<=50)return "var(--heat-two)";
    if(p<=75)return "var(--heat-three)";
    if(p<100)return "var(--heat-four)";

    return "var(--heat-five)";
};

activityHeatmap=function(){

    const year=activityYear;
    const first=new Date(year,0,1);
    const start=new Date(first);

    start.setDate(start.getDate()-(start.getDay()+6)%7);

    let weeks="";
    let activeDays=0;

    for(let d=new Date(start);d<=new Date(year,11,31);){

        let cells="";
        let month="";

        for(let i=0;i<7;i++){

            const key=dateKey(d);

            if(d.getFullYear()===year){

                if(d.getDate()===1){
                    month=d.toLocaleDateString(TodjeI18n.locale()+"-u-ca-gregory",{month:"short"});
                }

                const p=key<=dateKey()?dailyPercentage(key):0;

                if(p>0)activeDays++;

                cells+=`
                    <button class="tv-cell"
                        style="background:${percentageColor(p)}"
                        title="${key}: ${p}% completed"
                        aria-label="${key}: ${p}% completed"
                        onclick="openActivityDay('${key}')">
                    </button>`;

            }else{
                cells+='<span class="tv-cell-empty"></span>';
            }

            d.setDate(d.getDate()+1);
        }

        weeks+=`
            <div class="tv-week">
                <small>${month}</small>
                ${cells}
            </div>`;
    }

    return `
        <section class="card tv-activity-card">

            <div class="tv-heading">
                <div>
                    <h3>Activity overview</h3>
                    <p>Consistency throughout the year</p>
                </div>

                <div class="tv-year">
                    <button onclick="activityYear--;render()"
                        aria-label="Previous year">&#8249;</button>
                    <strong>${year}</strong>
                    <button onclick="activityYear++;render()"
                        aria-label="Next year">&#8250;</button>
                </div>
            </div>

            <div class="tv-heat-scroll">
                <div class="tv-heatmap">
                    <div class="tv-day-labels">
                        <small></small>
                        <span>Mon</span><span></span>
                        <span>Wed</span><span></span>
                        <span>Fri</span><span></span>
                        <span></span>
                    </div>
                    ${weeks}
                </div>
            </div>

            <div class="tv-heat-footer">
                <span>${activeDays} active days</span>

                <div class="tv-legend">
                    Less
                    ${[0,25,50,75,99,100].map(p=>`
                        <i style="background:${percentageColor(p)}"></i>
                    `).join("")}
                    More
                </div>
            </div>
        </section>`;
};

function todjeRefineOverview(){

    const content=document.getElementById("content");

    if(!content)return;

    const hero=content.querySelector(".todje-new-hero");

    content.classList.toggle("tv-overview",!!hero);

    if(!hero)return;

    const grid=hero.nextElementSibling;

    if(grid&&grid.classList.contains("grid")){

        grid.classList.add("tv-metrics");

        const symbols=[
            '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
            '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
            '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
            '<path d="M12 3c1 5 6 6 6 12a6 6 0 0 1-12 0c0-4 3-6 6-12Z"/>'
        ];

        Array.from(grid.children).forEach((card,i)=>{

            if(card.querySelector(".tv-metric-icon"))return;

            const icon=document.createElement("span");

            icon.className="tv-metric-icon";

            icon.innerHTML=`
                <svg viewBox="0 0 24 24"
                    fill="none" stroke="currentColor"
                    stroke-width="1.6"
                    stroke-linecap="round"
                    stroke-linejoin="round">
                    ${symbols[i]||symbols[0]}
                </svg>`;

            card.prepend(icon);
        });

        const heatmap=content.querySelector(".tv-activity-card");

        if(heatmap)grid.after(heatmap);
    }

    content.querySelectorAll(".routine-item").forEach(row=>{
        row.closest(".card")?.classList.add("tv-schedule");
    });

    if(typeof todjeNativeClock==="function"){
        todjeNativeClock();
    }
}

const todjeOverviewRender=render;

render=function(){

    todjeOverviewRender();
    todjeRefineOverview();
};

render();


/* TODJE NATIVE MOBILE NAVIGATION */

function todjeMobileNavigation(){

    let nav=document.getElementById("todje-mobile-nav");

    if(!nav){
        nav=document.createElement("nav");
        nav.id="todje-mobile-nav";
        nav.setAttribute("aria-label","Mobile navigation");
        document.body.appendChild(nav);
    }

    const items=[
        ["Dashboard","Overview",
        '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'],

        ["Activities","Activities",
        '<path d="m3 6 2 2 4-4M12 6h9M3 12l2 2 4-4M12 12h9M3 18l2 2 4-4M12 18h9"/>'],

        ["Calendar","Calendar",
        '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/>'],

        ["Journal","Journal",
        '<path d="M12 6C8 3 5 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-3-1-6-1-10 2ZM12 6v15"/>'],

        ["Goals","Goals",
        '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>']
    ];

    nav.innerHTML=items.map(([page,label,svg])=>`

        <button
            type="button"
            class="${current===page?"active":""}"
            aria-current="${current===page?"page":"false"}"
            onclick="navigate('${page}')">

            <svg viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                stroke-linejoin="round">

                ${svg}

            </svg>

            <span>${label}</span>

        </button>

    `).join("");
}

const todjeMobileRender=render;

render=function(){
    todjeMobileRender();
    todjeMobileNavigation();
};

todjeMobileNavigation();


/* TODJE NATIVE MOBILE EXPERIENCE */

(function(){

    function mobileHeader(){

        let bar=document.getElementById("todje-mobile-header");

        if(!bar){
            bar=document.createElement("div");
            bar.id="todje-mobile-header";
            document.body.appendChild(bar);
        }

        const p=data.profile||{};

        const avatar=p.photo&&
            /^data:image\/(png|jpeg|webp);base64,/.test(p.photo)
            ?`<img src="${esc(p.photo)}" alt="">`
            :todjNavIcon("Profile");

        bar.innerHTML=`

            <button class="tm-profile"
                aria-label="My profile"
                onclick="navigate('Profile')">
                ${avatar}
            </button>

            <strong>
                ${esc(current==="Dashboard"?"Overview":current)}
            </strong>

            <button class="tm-settings"
                aria-label="Settings"
                onclick="navigate('Settings')">
                ${todjNavIcon("Settings")}
            </button>
        `;

        if(window.innerWidth<=768){
            document.getElementById("sidebar")
                ?.classList.remove("open");
        }
    }

    const previousRender=render;

    render=function(){
        previousRender();
        mobileHeader();
    };

    window.addEventListener("resize",mobileHeader);

    mobileHeader();

})();


/* TODJE INDEPENDENT PROFILE NAVIGATION */

(function(){

    let profileOrigin=false;
    let settingsFromProfile=false;

    const previousNavigate=navigate;

    navigate=function(target){

        if(target==="Profile"){
            profileOrigin=true;
            settingsFromProfile=false;
        }

        return previousNavigate(target);
    };

    function updateProfileNavigation(){

        const modal=document.getElementById("sp-settings");

        if(!modal)return;

        const title=modal.querySelector(".sp-title");
        const back=modal.querySelector(".sp-back");
        const right=modal.querySelector(".sp-close");

        if(!title||!back||!right)return;

        const isProfile=
            !!modal.querySelector(".todje-profile-container");

        if(isProfile&&profileOrigin){

            title.textContent="My profile";

            right.classList.add("tm-profile-settings");
            right.innerHTML=todjNavIcon("Settings");
            right.setAttribute("aria-label","Settings");

            back.onclick=()=>{
                modal.remove();
                document.body.classList.remove("sp-open");
                profileOrigin=false;
                settingsFromProfile=false;
            };

            right.onclick=()=>{
                previousNavigate("Settings");
                profileOrigin=false;
                settingsFromProfile=true;
            };

        }else{

            right.classList.remove("tm-profile-settings");

            if(title.textContent==="Settings"&&settingsFromProfile){

                back.onclick=()=>{
                    navigate("Profile");
                };
            }
        }
    }

    const observer=new MutationObserver(()=>{
        observer.disconnect();

        try {
            updateProfileNavigation();
        } finally {
            observer.observe(document.body,{
                childList:true,
                subtree:true
            });
        }
    });

    observer.observe(document.body,{
        childList:true,
        subtree:true
    });

})();


/* TODJE SECURE PASSWORD MANAGEMENT */

async function todjeChangePassword(event) {
    event.preventDefault();

    const form = event.target;
    const fields = new FormData(form);
    const message = form.querySelector("#todje-password-status");
    const button = form.querySelector("button");

    const current = fields.get("current");
    const password = fields.get("new");

    if (password !== fields.get("confirm")) {
        message.textContent = "Passwords do not match.";
        message.style.color = "#dc2626";
        return;
    }

    button.disabled = true;
    message.textContent = "Updating password...";
    message.style.color = "inherit";

    try {
        const accountResponse = await fetch("api/account.php", {
            credentials: "same-origin",
            cache: "no-store"
        });

        if (!accountResponse.ok) {
            throw new Error("Please sign in again.");
        }

        const account = await accountResponse.json();

        const response = await fetch("api/account.php", {
            method: "POST",
            credentials: "same-origin",
            headers: {
                "Content-Type": "application/json",
                "X-CSRF-Token": account.csrf
            },
            body: JSON.stringify({
                action: "change_password",
                current_password: current,
                new_password: password
            })
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.error || "Password update failed.");
        }

        form.reset();
        message.textContent = "Password updated successfully.";
        message.style.color = "#16a34a";

    } catch (error) {
        message.textContent = error.message;
        message.style.color = "#dc2626";
    } finally {
        button.disabled = false;
    }
}


/* TODJE ACCOUNT SECURITY MANAGEMENT */

async function todjeAccountRequest(action = null) {
    const response = await fetch("api/account.php", {
        credentials: "same-origin",
        cache: "no-store"
    });

    if (!response.ok) {
        throw new Error("Please sign in again.");
    }

    const account = await response.json();

    if (!action) return account;

    const request = await fetch("api/account.php", {
        method: "POST",
        credentials: "same-origin",
        headers: {
            "Content-Type": "application/json",
            "X-CSRF-Token": account.csrf
        },
        body: JSON.stringify({action})
    });

    const result = await request.json();

    if (!request.ok || !result.success) {
        throw new Error(result.error || "Request failed.");
    }

    return result;
}

async function todjeLoadSecurity() {
    const panel = document.getElementById("todje-security-info");

    if (!panel) return;

    try {
        const account = await todjeAccountRequest();

        panel.innerHTML = `
            <div class="todje-security-summary">
                <small>Active sessions</small>
                <strong>${Number(account.active_sessions)}</strong>
            </div>

            <h3>Recent security activity</h3>

            ${account.history.map(item => `
                <div class="todje-security-event">
                    <strong>${esc(item.action.replaceAll("_"," "))}</strong>
                    <small>${esc(item.created_at)} UTC</small>
                </div>
            `).join("")}
        `;

    } catch (error) {
        panel.textContent = error.message;
    }
}

async function todjeRevokeSessions() {
    if (!confirm("Sign out of all other devices?")) return;

    try {
        const result = await todjeAccountRequest(
            "revoke_other_sessions"
        );

        alert(result.revoked + " other sessions revoked.");

        todjeLoadSecurity();

    } catch (error) {
        alert(error.message);
    }
}

async function todjeSecureLogout(destination = "home") {
    try {
        const account = await todjeAccountRequest();

        const cached = JSON.parse(
            localStorage.getItem(window.todjeCurrentDataKey) || "null"
        );

        if (cached && cached.pending) {
            alert("Your changes are not synchronized yet. Please wait before signing out.");
            return;
        }

        const form = document.createElement("form");

        form.method = "POST";
        if (localStorage.getItem("todje-push-owner") === String(window.todjeCurrentUserId)) {
            await todjeDisablePush();
        }
        form.action = "logout.php";
        const next = document.createElement("input");
        next.type = "hidden";
        next.name = "destination";
        next.value = destination;
        form.appendChild(next);

        const token = document.createElement("input");
        token.type = "hidden";
        token.name = "csrf";
        token.value = account.csrf;

        form.appendChild(token);
        document.body.appendChild(form);
        form.submit();

    } catch (error) {
        alert(error.message);
    }
}

todjLogout = todjeSecureLogout;
todjAccountLock = todjeSecureLogout;


/* TODJE SIMPLIFIED SECURITY */

todjeLoadSecurity = async function () {
    const panel = document.getElementById("todje-security-info");

    if (!panel) return;

    try {
        const account = await todjeAccountRequest();

        panel.innerHTML = `
            <div class="todje-security-summary">
                <small>Active sessions</small>
                <strong>${Number(account.active_sessions)}</strong>
            </div>
        `;
    } catch (error) {
        panel.textContent = error.message;
    }
};

async function todjeLoadHistory() {
    const panel = document.getElementById("todje-security-history");

    if (!panel) return;

    try {
        const account = await todjeAccountRequest();

        panel.innerHTML = account.history.map(item => `
            <div class="todje-security-event">
                <strong>${esc(item.action.replaceAll("_"," "))}</strong>
                <small>${esc(item.created_at)} UTC</small>
            </div>
        `).join("") || "No security activity yet.";

    } catch (error) {
        panel.textContent = error.message;
    }
}


/* TODJE BACKUP RESTORATION */

function todjeRestoreBackup() {
    const picker = document.createElement("input");

    picker.type = "file";
    picker.accept = ".json,application/json";

    picker.onchange = async function () {
        const file = picker.files[0];

        if (!file) return;

        try {
            if (file.size > 10 * 1024 * 1024) {
                throw new Error("Backup file is too large.");
            }

            const restored = JSON.parse(await file.text());

            const required = [
                "journal", "tasks", "study", "events", "goals"
            ];

            if (!restored ||
                typeof restored !== "object" ||
                Array.isArray(restored) ||
                !required.every(key => Array.isArray(restored[key]))) {
                throw new Error("Invalid Todje backup.");
            }

            for (const key of [
                "routines", "focusSessions", "customCategories"
            ]) {
                if (key in restored && !Array.isArray(restored[key])) {
                    throw new Error("Invalid backup structure.");
                }
            }

            if (!confirm(
                "Restore this backup? Your current records will be replaced."
            )) return;

            const cached = JSON.parse(
                localStorage.getItem(window.todjeCurrentDataKey) || "null"
            );

            if (cached && cached.pending) {
                throw new Error("Wait for current changes to synchronize.");
            }

            exportData();

            restored.routines ??= [];
            restored.routineLogs ??= {};
            restored.focusSessions ??= [];
            restored.customCategories ??= [];
            restored.profile ??= {};
            restored.timer ??= null;

            data = restored;

            save();
            render();

            alert(
                "Backup loaded. Allow synchronization to finish before signing out."
            );

        } catch (error) {
            alert("Restore failed: " + error.message);
        }
    };

    picker.click();
}


/* TODJE ACTIVITY REMINDERS */

async function todjeNotify(title, body, tag) {
    if (!("Notification" in window) ||
        Notification.permission !== "granted") {
        return false;
    }

    const registration =
        await navigator.serviceWorker.getRegistration();

    if (!registration || !registration.active) {
        throw new Error("Notification service is not ready.");
    }

    await registration.showNotification(title, {
        body,
        icon: "/assets/icons/todje-192-v3.png",
        tag
    });

    return true;
}

todjeEnableNotifications = async function () {
    if (!("Notification" in window) ||
        !("serviceWorker" in navigator)) {
        alert("Notifications are not supported on this device.");
        return;
    }

    const permission = await Notification.requestPermission();

    if (permission === "granted") {
        localStorage.setItem("todje-reminders", "on");
        alert("Notifications enabled.");
    } else {
        alert("Notification permission: " + permission);
    }

    render();
};

todjeTestNotification = async function () {

    try {
        await todjeTestPush();
    } catch (error) {
        alert(error.message);
    }

};

let todjeReminderBusy = false;

async function todjeCheckReminders() {
    if (todjeReminderBusy ||
        localStorage.getItem("todje-reminders") !== "on") {
        return;
    }

    if (!("Notification" in window) ||
        Notification.permission !== "granted") {
        return;
    }

    todjeReminderBusy = true;

    try {
        const now = new Date();
        const date = dateKey(now);

        const minutes = Number(
            localStorage.getItem("todje-reminder-minutes") || 0
        );

        const sentKey = "todje-reminders-sent:" + date;

        const sent = JSON.parse(
            localStorage.getItem(sentKey) || "{}"
        );

        for (const item of todjDayItems(date)) {
            if (item.done || !item.start) continue;

            const start = new Date(date + "T" + item.start);

            const remaining =
                (start.getTime() - now.getTime()) / 60000;

            const id = JSON.stringify([
                item.kind,
                item.id ?? item.index,
                item.title,
                item.start
            ]);

            if (remaining >= 0 &&
                remaining <= minutes &&
                !sent[id]) {

                const delivered = await todjeNotify(
                    "Upcoming activity",
                    "Starts at " + item.start,
                    "todje-" + date + "-" + id
                );

                if (delivered) {
                    sent[id] = true;

                    localStorage.setItem(
                        sentKey,
                        JSON.stringify(sent)
                    );
                }
            }
        }

    } catch (error) {
        console.error("Todje reminders:", error);
    } finally {
        todjeReminderBusy = false;
    }
}

// Background scheduler replaces the local timer.

document.addEventListener("visibilitychange", () => {
    // Background scheduler handles reminders.
});

// Background reminders enabled.


/* TODJE MULTILINGUAL INTERFACE */

Object.assign(todjeTranslations, {
    "Settings":["Paramètres","الإعدادات"],
    "Preferences":["Préférences","التفضيلات"],
    "Privacy & security":["Confidentialité et sécurité","الخصوصية والأمان"],
    "Account security":["Sécurité du compte","أمان الحساب"],
    "My data":["Mes données","بياناتي"],
    "About Todje":["À propos de Todje","حول Todje"],
    "Log out":["Déconnexion","تسجيل الخروج"],
    "Activities":["Activités","الأنشطة"],
    "Overview":["Vue d'ensemble","نظرة عامة"],
    "Personal Workspace":["Espace personnel","مساحة العمل الشخصية"],
    "PERSONAL WORKSPACE":["ESPACE PERSONNEL","مساحة العمل الشخصية"],
    "Daily progress":["Progression quotidienne","التقدم اليومي"],
    "Today":["Aujourd'hui","اليوم"],
    "Tomorrow":["Demain","غداً"],
    "Recurring":["Récurrentes","متكررة"],
    "Activity":["Activité","نشاط"],
    "Add activity":["Ajouter une activité","إضافة نشاط"],
    "New activity":["Nouvelle activité","نشاط جديد"],
    "Title":["Titre","العنوان"],
    "Date":["Date","التاريخ"],
    "Start time":["Heure de début","وقت البدء"],
    "End time":["Heure de fin","وقت الانتهاء"],
    "Duration":["Durée","المدة"],
    "Repeat":["Répéter","التكرار"],
    "Every day":["Chaque jour","كل يوم"],
    "Weekdays":["Jours ouvrables","أيام العمل"],
    "Weekends":["Week-ends","عطلة نهاية الأسبوع"],
    "Notes":["Notes","ملاحظات"],
    "Save":["Enregistrer","حفظ"],
    "Cancel":["Annuler","إلغاء"],
    "Edit":["Modifier","تعديل"],
    "Delete":["Supprimer","حذف"],
    "Archive":["Archiver","أرشفة"],
    "Completed":["Terminé","مكتمل"],
    "Pending":["En attente","قيد الانتظار"],
    "Progress":["Progression","التقدم"],
    "Activity history":["Historique des activités","سجل الأنشطة"],
    "Active days":["Jours actifs","الأيام النشطة"],
    "Schedule":["Planning","الجدول"],
    "Streak":["Série","الأيام المتتالية"],
    "Reflections":["Réflexions","التأملات"],
    "New entry":["Nouvelle entrée","إدخال جديد"],
    "Challenges":["Défis","التحديات"],
    "Search":["Rechercher","بحث"],
    "All":["Tous","الكل"],
    "In progress":["En cours","قيد التنفيذ"],
    "Achieved":["Atteint","تم الإنجاز"],
    "New goal":["Nouvel objectif","هدف جديد"],
    "Deadline":["Date limite","الموعد النهائي"],
    "Milestones":["Étapes","المراحل"],
    "My profile":["Mon profil","ملفي الشخصي"],
    "Full name":["Nom complet","الاسم الكامل"],
    "Occupation":["Profession","المهنة"],
    "Phone number":["Numéro de téléphone","رقم الهاتف"],
    "Country":["Pays","الدولة"],
    "Location":["Localisation","الموقع"],
    "Vision":["Vision","الرؤية"],
    "Change password":["Modifier le mot de passe","تغيير كلمة المرور"],
    "Current password":["Mot de passe actuel","كلمة المرور الحالية"],
    "New password":["Nouveau mot de passe","كلمة المرور الجديدة"],
    "Confirm new password":["Confirmer le mot de passe","تأكيد كلمة المرور"],
    "Update password":["Mettre à jour le mot de passe","تحديث كلمة المرور"],
    "Active sessions":["Sessions actives","الجلسات النشطة"],
    "Manage sessions":["Gérer les sessions","إدارة الجلسات"],
    "Security history":["Historique de sécurité","سجل الأمان"],
    "Sign out of other devices":["Déconnecter les autres appareils","تسجيل الخروج من الأجهزة الأخرى"],
    "Download my data":["Télécharger mes données","تنزيل بياناتي"],
    "Restore backup":["Restaurer une sauvegarde","استعادة النسخة الاحتياطية"],
    "Your data":["Vos données","بياناتك"],
    "Activity reminders":["Rappels d'activités","تذكيرات الأنشطة"],
    "Enable reminders":["Activer les rappels","تفعيل التذكيرات"],
    "Remind me before":["Me rappeler avant","ذكرني قبل"],
    "Send test notification":["Envoyer une notification test","إرسال إشعار تجريبي"],
    "Current time zone":["Fuseau horaire actuel","المنطقة الزمنية الحالية"],
    "Good afternoon":["Bon après-midi","مساء الخير"],
    "Manage your profile":["Gérer votre profil","إدارة ملفك الشخصي"]
});


/* TODJE NAVIGATION LOCALIZATION */

function todjeLocalizeNavigation() {
    const roots = document.querySelectorAll(
        "#navigation, #page-title, #todje-mobile-nav, #todje-mobile-header"
    );

    for (const root of roots) {
        const walker = document.createTreeWalker(
            root, NodeFilter.SHOW_TEXT
        );

        let node;

        while (node = walker.nextNode()) {
            const value = node.nodeValue.trim();

            if (Object.hasOwn(todjeTranslations, value)) {
                node.nodeValue = todjeTranslate(value);
            }
        }
    }

    document.documentElement.lang =
        todjeLocale().split("-")[0];
}

const todjePreviousLanguageRender = render;

render = function (...args) {
    const result = todjePreviousLanguageRender.apply(this,args);
    todjeLocalizeNavigation();
    todjeApplyPreferences();
    return result;
};

const todjePreviousLanguageNavigate = navigate;

navigate = function (...args) {
    const result = todjePreviousLanguageNavigate.apply(this,args);
    todjeLocalizeNavigation();
    todjeApplyPreferences();
    return result;
};

document.addEventListener("click", event => {
    const choice = event.target.closest("[data-choice]");

    if (choice && choice.dataset.key === "todje-language") {
        setTimeout(() => location.reload(), 100);
    }
});

todjeLocalizeNavigation();
todjeApplyPreferences();



/* TODJE BACKGROUND PUSH */

todjeEnableNotifications = async function () {

    try {
        await todjeEnablePush();
        alert("Background notifications enabled.");
    } catch(error) {
        alert(error.message);
    }

    render();
};


/* TODJE DEVICE NOTIFICATION CONTROLLER */

window.todjeToggleDeviceNotifications = async function (control) {

    const enabled = control.checked;
    control.disabled = true;

    try {

        if (enabled) {
            await todjeEnablePush();
        } else {
            await todjeDisablePush();
        }

    } catch (error) {
        alert(error.message);
    } finally {
        await todjeRefreshNotificationSwitch();
    }
};

window.todjeRefreshNotificationSwitch = async function () {

    const control = document.getElementById(
        "todje-notification-switch"
    );

    if (!control) return;

    try {
        control.checked = await todjeDevicePushStatus();
    } catch (error) {
        control.checked = false;
        console.error(error);
    } finally {
        control.disabled = false;
    }
};

const todjeNotificationObserver = new MutationObserver(() => {

    const control = document.getElementById(
        "todje-notification-switch"
    );

    if (control && !control.dataset.initialized) {
        control.dataset.initialized = "1";
        todjeRefreshNotificationSwitch();
    }
});

todjeNotificationObserver.observe(document.body, {
    childList: true,
    subtree: true
});

todjeRefreshNotificationSwitch();

window.addEventListener(
    "focus",
    todjeRefreshNotificationSwitch
);

(function installNotificationSwitchStyle() {
    const style = document.createElement("style");
    style.textContent = `
        .todje-modern-switch {
            position:absolute !important;
            inset:0 !important;
            width:100% !important;
            height:100% !important;
            opacity:0 !important;
            margin:0 !important;
            z-index:2;
            cursor:pointer;
        }

        .todje-switch-track {
            position:absolute;
            inset:0;
            background:#9ca3af;
            border-radius:30px;
            transition:background .2s ease;
            pointer-events:none;
        }

        .todje-switch-track::before {
            content:"";
            position:absolute;
            width:22px;
            height:22px;
            left:3px;
            top:3px;
            border-radius:50%;
            background:#fff;
            box-shadow:0 1px 4px rgba(0,0,0,.15);
            transition:transform .2s ease;
        }

        .todje-modern-switch:checked + .todje-switch-track {
            background:#2563eb;
        }

        .todje-modern-switch:checked + .todje-switch-track::before {
            transform:translateX(20px);
        }

        .todje-modern-switch:disabled + .todje-switch-track {
            opacity:.5;
        }

        .todje-modern-switch:focus-visible + .todje-switch-track {
            outline:2px solid #2563eb;
            outline-offset:3px;
        }
    `;
    document.head.appendChild(style);
})();

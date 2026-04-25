

/**********************
 * STATE & SEED DATA  *
 **********************/
let currentRole = 'Student';
let activeCompanyId = null;
let grievanceAttachment = null;

const emojis = ["😀","😁","😂","🤣","😉","😊","😎","😍","🤔","😐","🙄","😏","😪","😭","😡","👍","👎","👋","🔥","✨"];
const announcements = ["Google Shortlist Released.", "Amazon OA @ 2 PM.", "Oracle PPT in Room 101."];

const companies = [
    { id: 1, name: "Google", logo: "G", color: "bg-blue-600", role: "Software Engineer", ctc: "32 LPA", cpi: 8.5, applicants: 142, status: "Approved",
        chats: [{ type: 'system', text: "Drive Started" }, { type: 'coord', text: "Shared Shortlist", time: "10:00 AM" }] },
    { id: 2, name: "Amazon", logo: "A", color: "bg-orange-500", role: "SDE Intern", ctc: "80K / Month", cpi: 7.5, applicants: 310, status: "Approved",
        chats: [{ type: 'system', text: "JAF Approved" }, { type: 'company', text: "OA Links sent", time: "Yesterday" }] },
    { id: 3, name: "Zomato", logo: "Z", color: "bg-red-500", role: "SDE-1", ctc: "28 LPA", cpi: 7.5, applicants: 0, status: "Pending",
        chats: [{ type:'system', text:'JAF Submitted. Awaiting Approval.' }] }
];

// Simple in-memory per-student calendars (demo)
const studentCalendars = {
    "2022UG1000": [
        { title:"Technical Interview", date:"2026-02-15", start:"10:00", end:"10:45", withCompany:"Google", location:"Google Meet", notes:"DSA focus" }
    ],
    "SELF": [
        { title:"Resume Review", date:"2026-02-13", start:"11:00", end:"11:30", withCompany:"Placement Cell", location:"TPO Office", notes:"Bring latest CV" }
    ],
    "COORDINATOR_SELF": [
        { title:"Panel Sync", date:"2026-02-14", start:"09:30", end:"10:00", withCompany:"TPO", location:"TPO Office", notes:"Discuss rounds" }
    ]
};
let calTarget = { roll: null, name: null }; // which student's calendar is open

// Applicants list state
let currentApplicants = [];        // {name, roll, branch, status}[]
let currentApplicantsCompanyId = null;
let selectedRolls = new Set();     // selected roll numbers for bulk
let currentStatusFilter = 'All';   // Applicants filter

/**********************
 * INIT
 **********************/
window.onload = function() {
    renderTicker();
    renderCompanyList();
    updateTotalCount();
    primeEmojiPicker();
    primeChatEnter();
    primeGlobalClickClose();
};

function primeEmojiPicker(){
    const emojiGrid = document.getElementById('emoji-grid-content');
    if (!emojiGrid) return;
    emojis.forEach(e => {
        const span = document.createElement('div');
        span.className = 'emoji-btn';
        span.innerText = e;
        span.onclick = () => {
            const input = document.getElementById('chat-input');
            if (!input) return;
            input.value += e;
            input.focus();
            toggleMicIcon();
        };
        emojiGrid.appendChild(span);
    });
}
function primeChatEnter(){
    const chatInput = document.getElementById('chat-input');
    if (chatInput) {
        chatInput.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') sendMessage();
        });
    }
}
function primeGlobalClickClose(){
    document.addEventListener('click', function(e) {
        const attachMenu = document.getElementById('attachment-menu');
        const emojiMenu = document.getElementById('emoji-picker');
        if (!attachMenu || !emojiMenu) return;

        const attachBtn = e.target.closest('.fa-plus');
        const emojiBtn = e.target.closest('.fa-smile');
        const insideAttach = attachMenu.contains(e.target);
        const insideEmoji = emojiMenu.contains(e.target);

        if (!insideAttach && !attachBtn) attachMenu.classList.add('hidden');
        if (!insideEmoji && !emojiBtn) emojiMenu.classList.add('hidden');
    });
}

/**********************
 * TICKER & COMPANY LIST
 **********************/
function renderTicker() {
    const el = document.getElementById('ticker-content');
    if (!el) return;
    el.innerHTML = announcements.map(a => `<span class="mx-6"><i class="fas fa-bullhorn mr-1"></i>${a}</span>`).join('');
}
function updateTotalCount() {
    const el = document.getElementById('total-companies');
    if (!el) return;
    el.innerText = `${companies.length} Active`;
}
function filterCompanies(val) { renderCompanyList(val); }

function renderCompanyList(filter = "") {
    const list = document.getElementById('company-list');
    if (!list) return;
    list.innerHTML = "";
    const filtered = companies.filter(c => c.name.toLowerCase().includes(filter.toLowerCase()));

    filtered.forEach(c => {
        const isActive = (activeCompanyId === c.id);
        const bgClass = isActive ? "bg-gray-100 border-l-4 border-l-[var(--brand)]" : "bg-white hover:bg-gray-50 border-l-4 border-l-transparent";
        let statusBadge = c.status === "Pending" ?
            `<span class="text-[10px] bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded border border-yellow-200 font-bold"><i class="fas fa-clock mr-1"></i>Pending</span>` :
            `<span class="text-[10px] bg-green-100 text-green-700 px-1.5 py-0.5 rounded font-bold">Live</span>`;

        const item = document.createElement('div');
        item.className = `flex items-center p-4 cursor-pointer border-b border-gray-100 transition-all ${bgClass}`;
        item.setAttribute('onclick', `selectCompany(${c.id})`);
        item.innerHTML = `
      <div class="w-12 h-12 rounded-full ${c.color} flex items-center justify-center text-white font-bold text-lg shadow-sm flex-none">${c.logo}</div>
      <div class="ml-4 flex-1 min-w-0">
        <div class="flex justify-between items-center mb-1">
          <span class="font-bold text-gray-800 text-sm truncate">${c.name}</span>
          ${statusBadge}
        </div>
        <div class="flex justify-between items-center text-xs text-gray-500">
          <span class="truncate pr-2">${c.role}</span>
          <span class="flex-none font-medium text-gray-600 bg-gray-100 px-1.5 rounded">${c.applicants}</span>
        </div>
      </div>
    `;
        list.appendChild(item);
    });
}

/**********************
 * RIGHT PANEL (OVERLAY) FLOW
 **********************/
function openRightPanel() { document.getElementById('right-panel').classList.add('open'); }
function closeRightPanel() {
    document.getElementById('right-panel').classList.remove('open');
    activeCompanyId = null;
    renderCompanyList();
}
function resetView() { closeRightPanel(); }

function selectCompany(id) {
    activeCompanyId = id;
    const company = companies.find(c => c.id === id);

    document.getElementById('detail-view').classList.remove('hidden');
    document.getElementById('chat-view').classList.add('hidden');
    populateDetails(company);
    renderCompanyList();
    checkRoles(company);
    openRightPanel();
}

function populateDetails(c) {
    document.getElementById('detail-name').innerText = c.name;
    document.getElementById('detail-role').innerText = c.role;
    document.getElementById('detail-ctc').innerText = c.ctc;
    document.getElementById('detail-cpi').innerText = c.cpi;
    document.getElementById('detail-applicants').innerText = c.applicants;
    const logo = document.getElementById('detail-logo');
    logo.className = `w-12 h-12 rounded-full flex items-center justify-center text-white text-xl font-bold shadow-sm ${c.color}`;
    logo.innerText = c.logo;

    const statusEl = document.getElementById('detail-status');
    if (c.status === "Pending") {
        statusEl.className = "px-2 py-0.5 text-[10px] font-bold rounded bg-yellow-100 text-yellow-700 uppercase";
        statusEl.innerText = "Pending";
    } else {
        statusEl.className = "px-2 py-0.5 text-[10px] font-bold rounded bg-green-100 text-green-700 uppercase";
        statusEl.innerText = "Open";
    }
}

/**********************
 * CHAT VIEW
 **********************/
function openChatView() {
    const company = companies.find(c => c.id === activeCompanyId);
    document.getElementById('detail-view').classList.add('hidden');
    document.getElementById('chat-view').classList.remove('hidden');
    document.getElementById('chat-header-name').innerText = company.name;
    const av = document.getElementById('chat-header-avatar');
    av.innerText = company.logo;
    av.className = `w-10 h-10 rounded-full text-white flex items-center justify-center font-bold text-sm mr-3 shadow-sm cursor-pointer ${company.color}`;
    renderChat(company);
    checkChatPermissions();
}
function backToDetails() {
    document.getElementById('chat-view').classList.add('hidden');
    document.getElementById('detail-view').classList.remove('hidden');
}

function renderChat(company) {
    const container = document.getElementById('messages-container');
    if (!container) return;
    container.innerHTML = "";
    let myType = 'coord';
    if (currentRole === 'Recruiter') myType = 'company';
    else if (['Coordinator','Validator','Student'].includes(currentRole)) myType = 'coord';

    company.chats.forEach(chat => {
        if (chat.type === 'system') {
            container.innerHTML += `<div class="flex justify-center my-3"><span class="bg-[#FFF4B8] text-gray-600 text-[10px] px-3 py-1 rounded-full shadow-sm font-medium tracking-wide border border-[#f0e6a8]">${chat.text}</span></div>`;
            return;
        }
        let isMe = (chat.type === myType);
        if (myType === 'coord' && chat.type === 'validator') isMe = true;

        let align = isMe ? "justify-end" : "justify-start";
        let bg = isMe ? "bg-[#d9fdd3] msg-right" : "bg-white msg-left";
        let senderLabel = "", labelColor = "text-gray-500";
        if (chat.type === 'coord') { senderLabel = "Coordinator"; labelColor = "text-blue-600"; }
        else if (chat.type === 'company') { senderLabel = "Recruiter"; labelColor = "text-orange-600"; }
        else if (chat.type === 'validator') { senderLabel = "Placement Incharge"; labelColor = "text-purple-600"; }

        let contentHtml = `<div class="text-slate-800 break-words leading-snug text-sm">${chat.text}</div>`;
        if (chat.mediaType === 'doc')
            contentHtml = `<div class="flex items-center gap-3 bg-gray-100 p-3 rounded-lg mb-1 min-w-[200px]"><div class="bg-red-500 text-white w-8 h-8 rounded flex items-center justify-center"><i class="fas fa-file-pdf"></i></div><div class="text-xs text-gray-700 font-medium">Document.pdf<br><span class="text-gray-400 font-normal">240 KB • PDF</span></div></div>`;
        else if (chat.mediaType === 'contact')
            contentHtml = `<div class="flex items-center gap-3 bg-gray-100 p-3 rounded-lg mb-1 min-w-[200px]"><div class="bg-blue-500 text-white w-8 h-8 rounded-full flex items-center justify-center"><i class="fas fa-user"></i></div><div class="text-xs text-blue-600 font-medium">HR Contact<br><span class="text-gray-400 font-normal">Message</span></div></div>`;

        container.innerHTML += `
      <div class="flex ${align} mb-1 msg-bubble group">
        <div class="msg-options hidden absolute top-1 right-2 z-20 cursor-pointer"><i class="fas fa-chevron-down text-gray-400 text-xs"></i></div>
        <div class="${bg} rounded-lg px-2 pt-2 pb-1 max-w-[80%] md:max-w-[65%] shadow-[0_1px_0.5px_rgba(0,0,0,0.13)]">
          ${contentHtml}
          <div class="flex items-center justify-end gap-1 mt-0.5 select-none">
            <span class="text-[9px] font-bold ${labelColor} ${isMe ? 'hidden' : 'block'} mr-1">${senderLabel}</span>
            <span class="text-[9px] text-gray-500 min-w-[45px] text-right">${chat.time || '12:05'}</span>
            ${isMe ? '<i class="fas fa-check-double text-[#53bdeb] text-[10px]"></i>' : ''}
          </div>
        </div>
      </div>`;
    });

    const scrollArea = document.getElementById('chat-scroll-area');
    if (scrollArea) scrollArea.scrollTop = scrollArea.scrollHeight;
}
function toggleMicIcon() {
    const input = document.getElementById('chat-input');
    const icon = document.getElementById('send-icon');
    if (!input || !icon) return;
    icon.className = input.value.trim().length > 0 ? "fas fa-paper-plane text-xl text-[var(--brand)]" : "fas fa-microphone text-xl";
}
function toggleAttachmentMenu() { document.getElementById('attachment-menu').classList.toggle('hidden'); }
function toggleEmojiPicker() { document.getElementById('emoji-picker').classList.toggle('hidden'); }
function sendMessage() {
    const input = document.getElementById('chat-input');
    if (!input) return;
    const text = input.value.trim();
    if(!text) return;
    const c = companies.find(i => i.id === activeCompanyId);
    let type = 'coord';
    if (currentRole === 'Recruiter') type = 'company';
    else if (currentRole === 'Validator') type = 'validator';
    c.chats.push({ type: type, text: text, time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) });
    input.value = "";
    toggleMicIcon();
    renderChat(c);
}
function sendMockMedia(mediaType) {
    const c = companies.find(i => i.id === activeCompanyId);
    let type = 'coord';
    if (currentRole === 'Recruiter') type = 'company';
    else if (currentRole === 'Validator') type = 'validator';
    let text = mediaType === 'image' ? "📷 Photo" : mediaType === 'video' ? "🎥 Video" : mediaType === 'doc' ? "📄 Document" : "👤 Contact";
    c.chats.push({ type: type, text: text, mediaType: mediaType, time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) });
    document.getElementById('attachment-menu').classList.add('hidden');
    renderChat(c);
}
function checkChatPermissions() {
    const inputArea = document.getElementById('chat-input-area');
    const readOnly = document.getElementById('read-only-msg');
    if (currentRole === 'Student') {
        inputArea.classList.add('hidden'); inputArea.classList.remove('flex','items-end');
        readOnly.classList.remove('hidden'); readOnly.classList.add('flex');
    } else {
        inputArea.classList.remove('hidden'); inputArea.classList.add('flex','items-end');
        readOnly.classList.remove('flex'); readOnly.classList.add('hidden');
    }
}

/**********************
 * ROLES / BUTTONS
 **********************/
function changeRole() {
    currentRole = document.getElementById('role-select').value;
    const btnPost = document.getElementById('btn-post-job');

    if (currentRole === 'Recruiter') { btnPost.classList.remove('hidden'); btnPost.classList.add('flex'); }
    else { btnPost.classList.add('hidden'); btnPost.classList.remove('flex'); }

    // My Calendar visible for Student and Coordinator
    const showMyCal = (currentRole === 'Student' || currentRole === 'Coordinator');
    document.getElementById('btn-my-calendar')?.classList.toggle('hidden', !showMyCal);

    // Applicants visible to all
    document.getElementById('btn-view-applicants')?.classList.remove('hidden');

    if (activeCompanyId) {
        const c = companies.find(i => i.id === activeCompanyId);
        checkRoles(c);
        if (!document.getElementById('chat-view').classList.contains('hidden')) {
            checkChatPermissions();
            renderChat(c);
        }
    }
    renderCompanyList();
}

function checkRoles(c) {
    const approveBtn = document.getElementById('btn-approve');
    const downloadBtn = document.getElementById('btn-download');
    const applyBtn = document.getElementById('btn-apply');

    approveBtn.classList.add('hidden');
    downloadBtn.classList.add('hidden');
    applyBtn.classList.add('hidden');

    approveBtn.disabled = false;
    approveBtn.innerHTML = '<i class="fas fa-stamp"></i> Approve Drive';
    approveBtn.className = approveBtn.className.replace('bg-green-600 cursor-default opacity-90', 'bg-purple-600 hover:bg-purple-700');

    // Apply for Student/Coordinator
    if (currentRole === 'Student' || currentRole === 'Coordinator') applyBtn.classList.remove('hidden');
    // Export for Recruiter
    if (currentRole === 'Recruiter') downloadBtn.classList.remove('hidden');
    // Approve for Validator
    if (currentRole === 'Validator') {
        if (c.status === 'Approved') {
            approveBtn.innerHTML = '<i class="fas fa-check-circle"></i> Drive Approved';
            approveBtn.classList.remove('bg-purple-600', 'hover:bg-purple-700');
            approveBtn.classList.add('bg-green-600', 'cursor-default', 'opacity-90');
            approveBtn.onclick = null;
        } else approveBtn.onclick = () => approveCurrentCompany();
        approveBtn.classList.remove('hidden');
    }
}
function approveCurrentCompany() {
    const c = companies.find(i => i.id === activeCompanyId);
    c.status = "Approved";
    c.chats.push({ type: 'system', text: "Drive Approved by Placement Incharge. Live for students." });
    alert(`Success: ${c.name} has been approved.`);
    populateDetails(c);
    renderCompanyList();
    checkRoles(c);
}
function downloadApplicants() {
    const company = companies.find(c => c.id === activeCompanyId);
    if (!company) return;
    let csvContent = "data:text/csv;charset=utf-8,Student Name,Roll No,Branch,CPI,Status\n";
    const names = ["Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun"];
    const branches = ["CSE", "ECE"];
    const count = Math.min(company.applicants, 10);
    if (count === 0) { alert("No applicants."); return; }
    for(let i=0; i<count; i++) { csvContent += `${names[i%5]},2022UG${1000+i},${branches[i%2]},8.5,Applied\n`; }
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${company.name}_Applicants.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

/**********************
 * APPLY FORM
 **********************/
function openApplyModal() { document.getElementById('apply-modal').classList.remove('hidden'); }
function closeApplyModal() { document.getElementById('apply-modal').classList.add('hidden'); }
function submitApplication() {
    const company = companies.find(c => c.id === activeCompanyId);
    const name = document.getElementById('app-name').value.trim();
    const roll = document.getElementById('app-roll').value.trim();
    const branch = document.getElementById('app-branch').value;
    const cpi = parseFloat(document.getElementById('app-cpi').value);
    const resume = document.getElementById('app-resume').value.trim();

    if (!name || !roll || !branch || !resume || isNaN(cpi)) {
        alert('Please complete all fields (CPI must be a number).');
        return;
    }
    // Simplified check: increment applicant count
    company.applicants += 1;
    populateDetails(company);
    renderCompanyList();
    closeApplyModal();
    alert(`Application submitted to ${company.name}. All the best!`);
}

/**********************
 * APPLICANTS MODAL + FILTER + SELECT ALL + BULK
 **********************/
function openApplicantsModal() {
    const company = companies.find(c => c.id === activeCompanyId);
    if (!company) return;

    document.getElementById('app-modal-subtitle').innerText =
        `${company.name} • ${company.applicants} Candidates`;

    currentApplicantsCompanyId = company.id;
    selectedRolls = new Set();
    currentStatusFilter = 'All';

    const names = ["Aarav Sharma", "Vivaan Gupta", "Aditya Kumar", "Vihaan Singh", "Arjun Reddy"];
    const branches = ["CSE", "ECE"];
    const statuses = ["Applied", "Shortlisted", "Rejected", "Offered"];

    const N = Math.min(company.applicants || 0, 20);
    currentApplicants = [];
    for (let i = 0; i < N; i++) {
        const name = names[i%5];
        const roll = `2022UG${1000+i}`;
        const status = statuses[i % statuses.length];
        const branch = branches[i%2];
        currentApplicants.push({ name, roll, branch, status });
    }

    const container = document.getElementById('applicants-list-container');
    container.innerHTML = `
    <div class="bg-white border-b border-gray-200 p-3 flex items-center justify-between sticky top-0 z-10">
      <div class="flex gap-1 flex-wrap">
        ${["All","Applied","Shortlisted","Rejected","Offered"].map(st => `
          <button class="px-2 py-1 text-xs rounded ${st===currentStatusFilter ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}"
                  onclick="setApplicantsFilter('${st}')">${st}</button>
        `).join('')}
      </div>

      ${roleCanEditCalendar()
        ? `<div id="bulk-bar" class="flex items-center gap-2">
            <label class="text-xs text-gray-600 flex items-center gap-1">
              <input id="select-all" type="checkbox" class="accent-indigo-600" onchange="toggleSelectAll(this.checked)" />
              Select All (filtered)
            </label>
            <button onclick="openBulkUpdateModal()" class="text-xs px-2 py-1 rounded bg-yellow-600 text-white hover:bg-yellow-700 disabled:opacity-50" id="bulk-update-btn" disabled>
              <i class="fas fa-pen-to-square mr-1"></i>Bulk Update
            </button>
            <button onclick="openBulkDeleteModal()" class="text-xs px-2 py-1 rounded bg-red-600 text-white hover:bg-red-700 disabled:opacity-50" id="bulk-delete-btn" disabled>
              <i class="fas fa-calendar-xmark mr-1"></i>Bulk Delete
            </button>
          </div>`
        : `<div class="text-[11px] text-gray-500">Read-only</div>`
    }
    </div>
    <div id="applicants-list" class="bg-gray-50"></div>
  `;

    renderApplicantsList();
    document.getElementById('applicants-modal').classList.remove('hidden');
}
function closeApplicantsModal() {
    document.getElementById('applicants-modal').classList.add('hidden');
}

function roleCanEditCalendar() {
    return ['Coordinator','Recruiter','Validator'].includes(currentRole);
}

function setApplicantsFilter(st) {
    currentStatusFilter = st;
    selectedRolls.clear();
    renderApplicantsList();
}

function filteredApplicants() {
    return currentStatusFilter === 'All'
        ? currentApplicants
        : currentApplicants.filter(a => a.status === currentStatusFilter);
}

function renderApplicantsList() {
    const list = document.getElementById('applicants-list');
    if (!list) return;

    const roleEditable = roleCanEditCalendar();
    const filtered = filteredApplicants();

    const statusToBadge = {
        'Applied': 'bg-gray-100 text-gray-600',
        'Shortlisted': 'bg-blue-100 text-blue-700 border border-blue-200',
        'Rejected': 'bg-red-100 text-red-700 border border-red-200',
        'Offered': 'bg-green-100 text-green-700 border border-green-200'
    };

    list.innerHTML = filtered.map(app => {
        const checked = selectedRolls.has(app.roll) ? 'checked' : '';
        return `
      <div class="flex items-center p-3 border-b border-gray-100 hover:bg-gray-50">
        ${roleEditable ? `
          <input type="checkbox" class="mr-3 accent-indigo-600"
                 ${checked}
                 onchange="toggleSelectApplicant('${app.roll}', this.checked)">
        ` : ``}
        <div class="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-[10px] mr-3">${app.name.charAt(0)}</div>
        <div class="flex-1">
          <div class="font-bold text-gray-800 text-sm">${app.name}</div>
          <div class="text-[10px] text-gray-500">${app.roll}</div>
        </div>
        <div class="text-right">
          <div class="text-xs font-bold text-gray-700">${app.branch}</div>
          <span class="text-[9px] font-bold px-2 py-0.5 rounded ${statusToBadge[app.status] || 'bg-gray-100 text-gray-600'}">${app.status}</span>
        </div>
        <button class="ml-2 text-[10px] font-bold px-2 py-1 rounded border border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100"
                onclick="openCalendarFor('${app.roll}','${app.name.replace(/'/g, "\\'")}')">
          <i class="fas fa-calendar-alt mr-1"></i> Calendar
        </button>
      </div>`;
    }).join('');

    // Update header select-all state: check if all filtered are selected
    const selAll = document.getElementById('select-all');
    if (selAll) {
        const allRolls = new Set(filtered.map(a => a.roll));
        let allSelected = filtered.length > 0 && [...allRolls].every(r => selectedRolls.has(r));
        selAll.checked = allSelected;
        selAll.indeterminate = !allSelected && selectedRolls.size > 0 && selectedRolls.size < allRolls.size;
    }

    updateBulkBar();
}

function toggleSelectApplicant(roll, checked) {
    if (checked) selectedRolls.add(roll); else selectedRolls.delete(roll);
    updateBulkBar();

    const selAll = document.getElementById('select-all');
    if (selAll) {
        const filtered = filteredApplicants();
        const allRolls = new Set(filtered.map(a => a.roll));
        let allSelected = filtered.length > 0 && [...allRolls].every(r => selectedRolls.has(r));
        selAll.checked = allSelected;
        selAll.indeterminate = !allSelected && selectedRolls.size > 0 && selectedRolls.size < allRolls.size;
    }
}

function toggleSelectAll(checked) {
    const filtered = filteredApplicants();
    if (checked) filtered.forEach(a => selectedRolls.add(a.roll));
    else filtered.forEach(a => selectedRolls.delete(a.roll));
    renderApplicantsList();
}

function updateBulkBar() {
    const canEdit = roleCanEditCalendar();
    if (!canEdit) return;
    const hasAny = selectedRolls.size > 0;
    const updBtn = document.getElementById('bulk-update-btn');
    const delBtn = document.getElementById('bulk-delete-btn');
    if (updBtn) updBtn.disabled = !hasAny;
    if (delBtn) delBtn.disabled = !hasAny;
}

/**********************
 * CALENDAR MODAL (Per Student)
 **********************/
function openCalendarFor(roll, name) {
    // All roles can open any calendar; students read-only (no editor)
    calTarget = { roll, name };
    document.getElementById('cal-title').innerText = roll === 'SELF' ? 'My Calendar' : `Calendar • ${name}`;
    document.getElementById('cal-subtitle').innerText = roll === 'SELF' ? 'Visible to you only' : `Roll: ${roll}`;
    document.getElementById('cal-editor').classList.toggle('hidden', !roleCanEditCalendar());
    renderCalendar();
    document.getElementById('calendar-modal').classList.remove('hidden');
}
function closeCalendar() { document.getElementById('calendar-modal').classList.add('hidden'); }

function getCalStore() {
    const key = calTarget.roll;
    if (!studentCalendars[key]) studentCalendars[key] = [];
    return studentCalendars[key];
}
function renderCalendar() {
    const list = document.getElementById('cal-events');
    if (!list) return;
    const events = [...getCalStore()];
    events.sort((a,b)=> (a.date||'').localeCompare(b.date||'') || (a.start||'').localeCompare(b.start||''));
    if (events.length === 0) {
        list.innerHTML = `<div class="text-center text-gray-500 text-sm bg-white border border-dashed border-gray-300 rounded-xl p-6">
      No events yet. ${roleCanEditCalendar() ? 'Use the form below to schedule an interview.' : ''}
    </div>`;
        return;
    }
    list.innerHTML = events.map((ev, idx) => `
    <div class="bg-white border border-gray-200 rounded-xl p-4 flex items-start justify-between">
      <div>
        <div class="text-sm font-bold text-slate-800">${ev.title || 'Interview'}</div>
        <div class="text-xs text-gray-500 mt-0.5">
          <i class="far fa-calendar-alt mr-1"></i>${ev.date || '-'} &nbsp;•&nbsp;
          <i class="far fa-clock mr-1"></i>${ev.start || '--'}–${ev.end || '--'}
        </div>
        <div class="text-xs text-gray-600 mt-1"><i class="fas fa-building mr-1"></i>${ev.withCompany || '-'}</div>
        <div class="text-xs text-gray-600"><i class="fas fa-location-dot mr-1"></i>${ev.location || '-'}</div>
        ${ev.notes ? `<div class="text-xs text-gray-600 mt-1"><i class="far fa-sticky-note mr-1"></i>${ev.notes}</div>` : ''}
      </div>
      ${roleCanEditCalendar() ? `
        <div class="flex items-center gap-2 ml-3">
          <button class="text-xs px-2 py-1 rounded border border-gray-300 hover:bg-gray-50" onclick="prefillEditor(${idx})"><i class="fas fa-pen mr-1"></i>Edit</button>
          <button class="text-xs px-2 py-1 rounded border border-red-300 text-red-700 hover:bg-red-50" onclick="deleteCalendarEvent(${idx})"><i class="fas fa-trash mr-1"></i>Delete</button>
        </div>` : ``}
    </div>
  `).join('');
}
function clearEditor() {
    document.getElementById('cal-date').value = '';
    document.getElementById('cal-start').value = '';
    document.getElementById('cal-end').value = '';
    document.getElementById('cal-type').value = 'Technical Interview';
    document.getElementById('cal-location').value = '';
    document.getElementById('cal-notes').value = '';
    document.getElementById('cal-editor').dataset.editing = '';
}
function prefillEditor(index) {
    if (!roleCanEditCalendar()) return;
    const ev = getCalStore()[index];
    document.getElementById('cal-date').value = ev.date || '';
    document.getElementById('cal-start').value = ev.start || '';
    document.getElementById('cal-end').value = ev.end || '';
    document.getElementById('cal-type').value = ev.title || 'Technical Interview';
    document.getElementById('cal-location').value = ev.location || '';
    document.getElementById('cal-notes').value = ev.notes || '';
    document.getElementById('cal-editor').dataset.editing = String(index);
    document.getElementById('cal-editor').scrollIntoView({ behavior: 'smooth', block: 'center' });
}
function saveCalendarEvent() {
    if (!roleCanEditCalendar()) return;
    const date = document.getElementById('cal-date').value;
    const start = document.getElementById('cal-start').value;
    const end = document.getElementById('cal-end').value;
    const title = document.getElementById('cal-type').value;
    const location = document.getElementById('cal-location').value;
    const notes = document.getElementById('cal-notes').value;
    const withCompany = companies.find(c=>c.id===activeCompanyId)?.name || 'Company';

    if (!date || !start || !end) { alert('Please fill date, start and end time.'); return; }
    const store = getCalStore();
    const editIdx = document.getElementById('cal-editor').dataset.editing;
    const payload = { title, date, start, end, withCompany, location, notes };

    if (editIdx === '' || editIdx === undefined) store.push(payload);
    else store[Number(editIdx)] = payload;

    clearEditor();
    renderCalendar();
}
function deleteCalendarEvent(index) {
    if (!roleCanEditCalendar()) return;
    const store = getCalStore();
    store.splice(index,1);
    renderCalendar();
}

/**********************
 * OWN CALENDAR (Student + Coordinator)
 **********************/
function openOwnCalendar() {
    if (currentRole === 'Coordinator') {
        openCalendarFor('COORDINATOR_SELF', 'My Calendar');
    } else {
        openCalendarFor('SELF', 'My Calendar');
    }
}

/**********************
 * BULK UPDATE / DELETE
 **********************/
function openBulkUpdateModal() {
    if (!roleCanEditCalendar()) return;
    document.getElementById('bulk-update-count').innerText = String(selectedRolls.size);
    document.getElementById('bulk-update-modal').classList.remove('hidden');
}
function closeBulkUpdateModal() { document.getElementById('bulk-update-modal').classList.add('hidden'); }

function applyBulkUpdate() {
    if (!roleCanEditCalendar()) return;

    const matchTitle = document.getElementById('bulk-upd-match-title').value.trim().toLowerCase();
    const matchDate  = document.getElementById('bulk-upd-match-date').value;

    const newDate = document.getElementById('bulk-upd-date').value;
    const newType = document.getElementById('bulk-upd-type').value;
    const newStart= document.getElementById('bulk-upd-start').value;
    const newEnd  = document.getElementById('bulk-upd-end').value;
    const newLoc  = document.getElementById('bulk-upd-location').value;
    const newNotes= document.getElementById('bulk-upd-notes').value;
    const createIfNone = document.getElementById('bulk-upd-create-if-none').checked;

    let updated = 0, created = 0;
    selectedRolls.forEach(roll => {
        if (!studentCalendars[roll]) studentCalendars[roll] = [];
        const list = studentCalendars[roll];

        // find matches
        let indexes = [];
        for (let i=0;i<list.length;i++){
            const ev = list[i];
            const titleOk = matchTitle ? (String(ev.title||'').toLowerCase().includes(matchTitle)) : true;
            const dateOk  = matchDate  ? (ev.date === matchDate) : true;
            if (titleOk && dateOk) indexes.push(i);
        }

        if (indexes.length === 0 && createIfNone) {
            if (!newDate || !newStart || !newEnd) return; // cannot create without core fields
            list.push({
                title: newType || 'Interview',
                date: newDate, start: newStart, end: newEnd,
                withCompany: companies.find(c=>c.id===activeCompanyId)?.name || 'Company',
                location: newLoc || '', notes: newNotes || ''
            });
            created++;
            return;
        }

        indexes.forEach(idx => {
            const ev = list[idx];
            if (newDate)  ev.date = newDate;
            if (newStart) ev.start = newStart;
            if (newEnd)   ev.end = newEnd;
            if (newType)  ev.title = newType;
            if (newLoc)   ev.location = newLoc;
            if (newNotes) ev.notes = newNotes;
            updated++;
        });
    });

    closeBulkUpdateModal();
    alert(`Bulk update done. Updated ${updated} event(s). ${created ? `Created ${created} new event(s).` : ''}`);

    // If calendar modal open for any selected, refresh
    const calModal = document.getElementById('calendar-modal');
    if (calModal && !calModal.classList.contains('hidden')) renderCalendar();
}

function openBulkDeleteModal() {
    if (!roleCanEditCalendar()) return;
    document.getElementById('bulk-del-count').innerText = String(selectedRolls.size);
    document.getElementById('bulk-delete-modal').classList.remove('hidden');
}
function closeBulkDeleteModal() { document.getElementById('bulk-delete-modal').classList.add('hidden'); }

function applyBulkDelete() {
    if (!roleCanEditCalendar()) return;

    const matchTitle = document.getElementById('bulk-del-title').value.trim().toLowerCase();
    const matchDate  = document.getElementById('bulk-del-date').value;

    if (!matchTitle && !matchDate) { alert('Provide at least a Title or a Date to match.'); return; }

    let deleted = 0;
    selectedRolls.forEach(roll => {
        if (!studentCalendars[roll]) return;
        const before = studentCalendars[roll].length;
        studentCalendars[roll] = studentCalendars[roll].filter(ev => {
            const titleOk = matchTitle ? (String(ev.title || '').toLowerCase().includes(matchTitle)) : true;
            const dateOk  = matchDate ? (ev.date === matchDate) : true;
            // remove if matches both criteria (AND); keep otherwise
            return !(titleOk && dateOk);
        });
        deleted += (before - studentCalendars[roll].length);
    });

    closeBulkDeleteModal();
    alert(`Deleted ${deleted} event(s) from selected students.`);

    const calModal = document.getElementById('calendar-modal');
    if (calModal && !calModal.classList.contains('hidden')) renderCalendar();
}

/**********************
 * GRIEVANCE
 **********************/
function toggleGrievancePanel() {
    const panel = document.getElementById('grievance-panel');
    panel.classList.toggle('hidden');
}
function attachGrievanceMedia(type) {
    grievanceAttachment = type;
    const preview = document.getElementById('grievance-attachment-preview');
    const label = document.getElementById('grievance-attachment-label');

    preview.classList.remove('hidden');
    if(type === 'image') label.innerHTML = '<i class="fas fa-image text-purple-600"></i> Image Attached';
    if(type === 'video') label.innerHTML = '<i class="fas fa-video text-red-600"></i> Video Attached';
}
function clearGrievanceAttachment() {
    grievanceAttachment = null;
    document.getElementById('grievance-attachment-preview').classList.add('hidden');
}
function postGrievance() {
    const text = document.getElementById('grievance-text').value;
    if(!text && !grievanceAttachment) return;

    const feed = document.getElementById('grievance-feed');
    let mediaContent = "";
    if(grievanceAttachment === 'image') {
        mediaContent = `<div class="mb-2 rounded-lg overflow-hidden"><div class="w-full h-40 bg-gray-200 flex items-center justify-center text-gray-500">[Image]</div></div>`;
    } else if(grievanceAttachment === 'video') {
        mediaContent = `<div class="mb-2 rounded-lg overflow-hidden relative bg-black h-40 flex items-center justify-center text-white"><i class="fas fa-play-circle text-4xl opacity-90"></i></div>`;
    }

    const newPost = `
    <div class="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
      <div class="flex justify-between items-start mb-2">
        <span class="text-[10px] font-bold text-red-600 bg-red-50 px-2 py-1 rounded border border-red-100">New Report</span>
        <span class="text-[10px] text-gray-400">Just Now</span>
      </div>
      ${mediaContent}
      <p class="text-sm text-gray-700 leading-relaxed">${text || ''}</p>
      <div class="mt-3 pt-3 border-t border-gray-100 flex justify-between items-center">
        <span class="text-[10px] text-gray-400 font-mono">ID: #GR-${Math.floor(Math.random()*1000)}</span>
        <span class="text-[10px] text-orange-600 font-bold bg-orange-50 px-2 py-0.5 rounded">Pending Review</span>
      </div>
    </div>`;
    feed.insertAdjacentHTML('afterbegin', newPost);

    document.getElementById('grievance-text').value = "";
    clearGrievanceAttachment();
}

/**********************
 * JAF (simple)
 **********************/
function openJAFModal() { document.getElementById('jaf-modal').classList.remove('hidden'); }
function closeJAFModal() { document.getElementById('jaf-modal').classList.add('hidden'); }
function submitJAF() {
    const name = document.getElementById('jaf-name').value;
    const role = document.getElementById('jaf-role').value || "New Role";
    const ctc  = document.getElementById('jaf-ctc').value || "TBD";
    const cpi  = Number(document.getElementById('jaf-cpi').value || 6.0);
    if(!name) return;
    companies.unshift({
        id: companies.length + 1, name: name, logo: name[0]?.toUpperCase() || 'C',
        color: "bg-indigo-600", role, ctc, cpi, applicants: 0, status: "Pending", chats: []
    });
    renderCompanyList();
    closeJAFModal();
    alert("Job Posted Successfully! Pending Approval.");
}
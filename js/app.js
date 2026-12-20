// JDuke Part
document.addEventListener('DOMContentLoaded', () => {
    // Cache core DOM elements
    const loginView  = document.getElementById('login-view');
    const appShell   = document.getElementById('app-shell');
    const main       = document.getElementById('main-content');
    const loginForm  = document.getElementById('login-form');
    const loginFb    = document.getElementById('login-feedback');
    const navUsers   = document.getElementById('nav-users');

    let currentUser = null;

    // Helper: show feedback banner inside a container
    function showFeedback(el, message, type = 'error') {
        el.textContent = message;
        el.className = `feedback ${type}`;
        el.classList.remove('hidden');
    }

    // Helper: highlight active sidebar link
    function setActiveNav(id) {
        document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));
        const active = document.getElementById(id);
        if (active) active.classList.add('active');
    }

    // Helper: format SQL datetime cleanly
    function formatDate(dateStr) {
        if (!dateStr) return '';
        const d = new Date(dateStr.replace(' ', 'T'));
        return d.toLocaleString('en-US', {
            month: 'long', day: 'numeric', year: 'numeric',
            hour: 'numeric', minute: '2-digit'
        });
    }

    // 1. Check session on initial load
    async function checkSession() {
        const res = await fetch('api/auth.php?action=check');
        const data = await res.json();
        if (data.authenticated) {
            currentUser = data.user;
            enterApp();
        } else {
            loginView.classList.remove('hidden');
            appShell.classList.add('hidden');
        }
    }

    function enterApp() {
        loginView.classList.add('hidden');
        appShell.classList.remove('hidden');
        // Hide Users link if not Admin (server also enforces this)
        navUsers.classList.toggle('hidden', currentUser.role !== 'Admin');
        loadDashboard('all');
    }

    // 2. Login submission (AJAX)
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;

        const res = await fetch('api/auth.php?action=login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();

        if (data.success) {
            currentUser = data.user;
            loginFb.classList.add('hidden');
            loginForm.reset();
            enterApp();
        } else {
            showFeedback(loginFb, data.message, 'error');
        }
    });

    // 3. Sidebar Navigation
    document.getElementById('nav-home').addEventListener('click', (e) => {
        e.preventDefault();
        loadDashboard('all');
    });

    document.getElementById('nav-new-contact').addEventListener('click', (e) => {
        e.preventDefault();
        loadNewContactForm();
    });

    navUsers.addEventListener('click', (e) => {
        e.preventDefault();
        loadUsersPage();
    });

    document.getElementById('nav-logout').addEventListener('click', async (e) => {
        e.preventDefault();
        await fetch('api/auth.php?action=logout', { method: 'POST' });
        currentUser = null;
        appShell.classList.add('hidden');
        loginView.classList.remove('hidden');
    });

    // 4. Dashboard View (Contacts + Filters)
    async function loadDashboard(filter = 'all') {
        setActiveNav('nav-home');
        const res = await fetch(`api/contacts.php?filter=${encodeURIComponent(filter)}`);
        const data = await res.json();
        const contacts = data.contacts || [];

        const rows = contacts.length
            ? contacts.map(c => {
                const badgeClass = c.type === 'Sales Lead' ? 'badge-sales' : 'badge-support';
                return `
                    <tr>
                        <td><strong>${c.title} ${c.firstname} ${c.lastname}</strong></td>
                        <td>${c.email}</td>
                        <td>${c.company}</td>
                        <td><span class="badge ${badgeClass}">${c.type}</span></td>
                        <td><a href="#" class="view-contact" data-id="${c.id}">View</a></td>
                    </tr>
                `;
            }).join('')
            : `<tr><td colspan="5">No contacts found.</td></tr>`;

        main.innerHTML = `
            <div class="page-header">
                <h1>Dashboard</h1>
                <button id="btn-add-contact" class="btn btn-primary">+ Add Contact</button>
            </div>
            <div class="card">
                <div class="filter-bar">
                    <strong>Filter By:</strong>
                    <button class="filter-btn ${filter === 'all' ? 'active' : ''}" data-filter="all">All</button>
                    <button class="filter-btn ${filter === 'sales' ? 'active' : ''}" data-filter="sales">Sales Leads</button>
                    <button class="filter-btn ${filter === 'support' ? 'active' : ''}" data-filter="support">Support</button>
                    <button class="filter-btn ${filter === 'assigned' ? 'active' : ''}" data-filter="assigned">Assigned to me</button>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Company</th>
                            <th>Type</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>${rows}</tbody>
                </table>
            </div>
        `;

        document.getElementById('btn-add-contact').addEventListener('click', loadNewContactForm);

        main.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', () => loadDashboard(btn.dataset.filter));
        });

        main.querySelectorAll('.view-contact').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                loadContactDetails(link.dataset.id);
            });
        });
    }

    // 5. New Contact Form
    async function loadNewContactForm() {
        setActiveNav('nav-new-contact');
        const res = await fetch('api/users.php?dropdown=1');
        const data = await res.json();
        const userOptions = (data.users || [])
            .map(u => `<option value="${u.id}">${u.firstname} ${u.lastname}</option>`)
            .join('');

        main.innerHTML = `
            <div class="page-header"><h1>New Contact</h1></div>
            <div class="card">
                <div id="contact-feedback" class="feedback hidden"></div>
                <form id="new-contact-form">
                    <div class="form-group" style="max-width:140px; margin-bottom:18px;">
                        <label for="c-title">Title</label>
                        <select id="c-title">
                            <option value="Mr.">Mr.</option>
                            <option value="Mrs.">Mrs.</option>
                            <option value="Ms.">Ms.</option>
                            <option value="Dr.">Dr.</option>
                            <option value="Prof.">Prof.</option>
                        </select>
                    </div>
                    <div class="form-grid">
                        <div class="form-group">
                            <label for="c-first">First Name</label>
                            <input type="text" id="c-first" placeholder="Jane" required />
                        </div>
                        <div class="form-group">
                            <label for="c-last">Last Name</label>
                            <input type="text" id="c-last" placeholder="Doe" required />
                        </div>
                        <div class="form-group">
                            <label for="c-email">Email</label>
                            <input type="email" id="c-email" placeholder="something@example.com" required />
                        </div>
                        <div class="form-group">
                            <label for="c-tel">Telephone</label>
                            <input type="tel" id="c-tel" placeholder="876-555-0199" required />
                        </div>
                        <div class="form-group">
                            <label for="c-company">Company</label>
                            <input type="text" id="c-company" required />
                        </div>
                        <div class="form-group">
                            <label for="c-type">Type</label>
                            <select id="c-type">
                                <option value="Sales Lead">Sales Lead</option>
                                <option value="Support">Support</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="c-assigned">Assigned To</label>
                            <select id="c-assigned">${userOptions}</select>
                        </div>
                    </div>
                    <div class="form-actions">
                        <button type="submit" class="btn btn-primary">Save</button>
                    </div>
                </form>
            </div>
        `;

        document.getElementById('new-contact-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const fb = document.getElementById('contact-feedback');
            const payload = {
                title:       document.getElementById('c-title').value,
                firstname:   document.getElementById('c-first').value,
                lastname:    document.getElementById('c-last').value,
                email:       document.getElementById('c-email').value,
                telephone:   document.getElementById('c-tel').value,
                company:     document.getElementById('c-company').value,
                type:        document.getElementById('c-type').value,
                assigned_to: document.getElementById('c-assigned').value
            };

            const r = await fetch('api/contacts.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const result = await r.json();
            showFeedback(fb, result.message, result.success ? 'success' : 'error');
            if (result.success) e.target.reset();
        });
    }

    // 6. Contact Details & Notes View
    async function loadContactDetails(id) {
        setActiveNav('nav-home');
        const res = await fetch(`api/contacts.php?id=${encodeURIComponent(id)}`);
        const data = await res.json();
        if (!data.success) return;

        const c = data.contact;
        const notes = data.notes || [];
        const switchLabel = c.type === 'Sales Lead' ? 'Switch to Support' : 'Switch to Sales Lead';

        const notesHtml = notes.length
            ? notes.map(n => `
                <div class="note-item">
                    <strong>${n.author_name}</strong>
                    <p>${n.comment}</p>
                    <div class="note-meta">${formatDate(n.created_at)}</div>
                </div>
            `).join('')
            : '<p style="color:#6b7280; padding:10px 0;">No notes yet.</p>';

        main.innerHTML = `
            <div class="page-header">
                <div>
                    <h1>${c.title} ${c.firstname} ${c.lastname}</h1>
                    <p style="font-size:0.85rem; color:#6b7280;">
                        Created on ${formatDate(c.created_at)} by ${c.created_by_name}<br />
                        Updated on ${formatDate(c.updated_at)}
                    </p>
                </div>
                <div style="display:flex; gap:10px;">
                    <button id="btn-assign" class="btn btn-success">✋ Assign to me</button>
                    <button id="btn-switch" class="btn btn-warning">⇄ ${switchLabel}</button>
                </div>
            </div>

            <div class="card">
                <div class="detail-grid">
                    <div>
                        <div class="detail-label">Email</div>
                        <div>${c.email}</div>
                    </div>
                    <div>
                        <div class="detail-label">Telephone</div>
                        <div>${c.telephone}</div>
                    </div>
                    <div>
                        <div class="detail-label">Company</div>
                        <div>${c.company}</div>
                    </div>
                    <div>
                        <div class="detail-label">Assigned To</div>
                        <div>${c.assigned_to_name}</div>
                    </div>
                </div>
            </div>

            <div class="card">
                <h3>📝 Notes</h3>
                <div style="margin:14px 0;">${notesHtml}</div>
                <div id="note-feedback" class="feedback hidden"></div>
                <form id="add-note-form">
                    <div class="form-group">
                        <label for="note-comment">Add a note about ${c.firstname}</label>
                        <textarea id="note-comment" rows="3" placeholder="Enter details here" required></textarea>
                    </div>
                    <div class="form-actions">
                        <button type="submit" class="btn btn-primary">Add Note</button>
                    </div>
                </form>
            </div>
        `;

        // Assign to me
        document.getElementById('btn-assign').addEventListener('click', async () => {
            await fetch('api/contacts.php', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: c.id, action: 'assign_to_me' })
            });
            loadContactDetails(c.id);
        });

        // Switch Sales Lead <-> Support
        document.getElementById('btn-switch').addEventListener('click', async () => {
            await fetch('api/contacts.php', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: c.id, action: 'switch_type' })
            });
            loadContactDetails(c.id);
        });

        // Add note
        document.getElementById('add-note-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const fb = document.getElementById('note-feedback');
            const comment = document.getElementById('note-comment').value.trim();

            const r = await fetch('api/notes.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ contact_id: c.id, comment })
            });
            const result = await r.json();
            if (result.success) {
                loadContactDetails(c.id);
            } else {
                showFeedback(fb, result.message, 'error');
            }
        });
    }

    // 7. Users List (Admin only)
    async function loadUsersPage() {
        setActiveNav('nav-users');
        const res = await fetch('api/users.php');
        const data = await res.json();

        if (!data.success) {
            main.innerHTML = `<div class="feedback error">${data.message}</div>`;
            return;
        }

        const rows = (data.users || []).map(u => `
            <tr>
                <td><strong>${u.firstname} ${u.lastname}</strong></td>
                <td>${u.email}</td>
                <td>${u.role}</td>
                <td>${u.created_at}</td>
            </tr>
        `).join('');

        main.innerHTML = `
            <div class="page-header">
                <h1>Users</h1>
                <button id="btn-add-user" class="btn btn-primary">+ Add User</button>
            </div>
            <div class="card">
                <table>
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Role</th>
                            <th>Created</th>
                        </tr>
                    </thead>
                    <tbody>${rows}</tbody>
                </table>
            </div>
        `;

        document.getElementById('btn-add-user').addEventListener('click', loadNewUserForm);
    }

    // 8. New User Form (Admin only)
    function loadNewUserForm() {
        setActiveNav('nav-users');
        main.innerHTML = `
            <div class="page-header"><h1>New User</h1></div>
            <div class="card">
                <div id="user-feedback" class="feedback hidden"></div>
                <form id="new-user-form">
                    <div class="form-grid">
                        <div class="form-group">
                            <label for="u-first">First Name</label>
                            <input type="text" id="u-first" placeholder="Jane" required />
                        </div>
                        <div class="form-group">
                            <label for="u-last">Last Name</label>
                            <input type="text" id="u-last" placeholder="Doe" required />
                        </div>
                        <div class="form-group">
                            <label for="u-email">Email</label>
                            <input type="email" id="u-email" placeholder="something@example.com" required />
                        </div>
                        <div class="form-group">
                            <label for="u-password">Password</label>
                            <input type="password" id="u-password" placeholder="Min 8 chars, 1 capital, 1 number" required />
                        </div>
                        <div class="form-group">
                            <label for="u-role">Role</label>
                            <select id="u-role">
                                <option value="Member">Member</option>
                                <option value="Admin">Admin</option>
                            </select>
                        </div>
                    </div>
                    <div class="form-actions">
                        <button type="submit" class="btn btn-primary">Save</button>
                    </div>
                </form>
            </div>
        `;

        document.getElementById('new-user-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const fb = document.getElementById('user-feedback');
            const payload = {
                firstname: document.getElementById('u-first').value,
                lastname:  document.getElementById('u-last').value,
                email:     document.getElementById('u-email').value,
                password:  document.getElementById('u-password').value,
                role:      document.getElementById('u-role').value
            };

            const r = await fetch('api/users.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const result = await r.json();
            showFeedback(fb, result.message, result.success ? 'success' : 'error');
            if (result.success) e.target.reset();
        });
    }

    // Boot app
    checkSession();
});
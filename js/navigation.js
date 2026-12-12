/* navigation.js - Builds the shared layout shell */
const Navigation = (() => {
  const navItems = [
    { group: 'المنهج', items: [
      { id: 'home', label: 'الرئيسية', icon: 'home', url: 'index.html' },
      { id: 'dashboard', label: 'لوحة الطالب', icon: 'layout-dashboard', url: 'dashboard.html' },
      { id: 'courses', label: 'المحتوى التعليمي', icon: 'book-open', url: 'courses.html' },
      { id: 'questions', label: 'بنك الأسئلة', icon: 'help-circle', url: 'question-bank.html' },
      { id: 'exams', label: 'الامتحانات', icon: 'file-text', url: 'exam-setup.html' },
    ]},
    { group: 'الاستكشاف', items: [
      { id: 'timeline', label: 'الخط الزمني', icon: 'clock', url: 'timeline.html' },
      { id: 'map', label: 'الخريطة التاريخية', icon: 'map', url: 'historical-map.html' },
      { id: 'figures', label: 'الشخصيات التاريخية', icon: 'users', url: 'figures.html' },
      { id: 'archive', label: 'الأرشيف التاريخي', icon: 'archive', url: 'archive.html' },
      { id: 'activities', label: 'الأنشطة التفاعلية', icon: 'gamepad-2', url: 'activities.html' },
    ]},
    { group: 'الملف الشخصي', items: [
      { id: 'mistakes', label: 'دفتر الأخطاء', icon: 'alert-triangle', url: 'mistake-notebook.html' },
      { id: 'bookmarks', label: 'المحفوظات', icon: 'bookmark', url: 'bookmarks.html' },
      { id: 'analytics', label: 'تحليل الأداء', icon: 'bar-chart-2', url: 'analytics.html' },
      { id: 'profile', label: 'الملف الشخصي', icon: 'user', url: 'profile.html' },
      { id: 'settings', label: 'الإعدادات', icon: 'settings', url: 'settings.html' },
    ]}
  ];

  function render(activePage) {
    const isRTL = document.documentElement.dir === 'rtl';
    
    // Sidebar HTML
    let navHTML = '';
    navItems.forEach(group => {
      navHTML += `<div class="sidebar__group-label">${group.group}</div>`;
      group.items.forEach(item => {
        const activeClass = item.id === activePage ? 'active' : '';
        navHTML += `
          <a href="${item.url}" class="nav-link ${activeClass}">
            <i data-lucide="${item.icon}" class="ico"></i>
            <span>${item.label}</span>
          </a>
        `;
      });
    });

    const sidebarHTML = `
      <aside class="sidebar" id="app-sidebar">
        <div class="sidebar__brand">
          <div class="sidebar__brand-mark">H</div>
          <div>
            <div class="sidebar__brand-text">HISTORIA</div>
            <div class="sidebar__brand-sub">Learn • Explore • Excel</div>
          </div>
        </div>
        <nav class="sidebar__nav">${navHTML}</nav>
        <div class="sidebar__footer">
          <button class="sidebar__collapse" id="collapse-btn">
            <i data-lucide="chevron-left" class="ico"></i> <span>تصغير القائمة</span>
          </button>
        </div>
      </aside>
      <div class="sidebar-scrim" id="sidebar-scrim"></div>
    `;

    // Topbar HTML
    const topbarHTML = `
      <header class="topbar">
        <button class="icon-btn md:hidden" id="menu-btn" aria-label="القائمة">
          <i data-lucide="menu"></i>
        </button>
        <div class="topbar__title">${activePage === 'dashboard' ? 'لوحة الطالب' : 'الرئيسية'}</div>
        <div class="topbar__spacer"></div>
        <div class="topbar__search">
          <i data-lucide="search" style="position:absolute; right:12px; top:10px; width:16px; color:var(--muted)"></i>
          <input type="text" placeholder="ابحث عن درس، شخصية، أو حدث..." style="padding-right:36px">
        </div>
        <button class="icon-btn" data-toggle-theme title="تغيير المظهر">
          <i data-lucide="moon"></i>
        </button>
        <button class="icon-btn" title="الإشعارات">
          <i data-lucide="bell"></i>
        </button>
        <div class="avatar" title="أحمد محمد">أح</div>
      </header>
    `;

    document.body.insertAdjacentHTML('afterbegin', `<div class="app">${sidebarHTML}<main class="main" id="main-content">${topbarHTML}</main></div>`);
    
    // Move original content into main
    const main = document.getElementById('main-content');
    const content = document.createElement('div');
    content.className = 'content';
    while (document.body.children.length > 1) {
      content.appendChild(document.body.children[1]);
    }
    main.appendChild(content);

    // Load icons
    lucide.createIcons();

    // Interactions
    document.getElementById('menu-btn')?.addEventListener('click', () => {
      document.getElementById('app-sidebar').classList.add('open');
      document.getElementById('sidebar-scrim').classList.add('open');
    });
    document.getElementById('sidebar-scrim')?.addEventListener('click', (e) => {
      document.getElementById('app-sidebar').classList.remove('open');
      e.target.classList.remove('open');
    });
  }

  return { render };
})();
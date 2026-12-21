// pages/index/index.js
const { announce, contest, learn, auth } = require('../../services/index');
const { getProfile, isVerified, isTeacher } = require('../../utils/auth');
const { fromNow } = require('../../utils/util');

Page({
  data: {
    loading: true,
    profile: null,
    isTeacher: false,
    isVerified: false,
    showAuthTip: false,
    announcements: [],
    contestTotal: 0,
    pendingCount: 0,
    todoTaskCount: 0,
    // keyword = 赛事库中的确切名称片段，用于匹配赛事 ID 后跳详情
    banners: [
      { image: '/assets/banners/070c67f5df116df9bf2be554777c98b2.jpg', title: '全国大学生机械创新设计大赛', keyword: '全国大学生机械创新设计大赛' },
      { image: '/assets/banners/23af9bf43bbd31dcac2e4f6d5d7dd96c.jpg', title: '蓝桥杯全国软件和信息技术大赛', keyword: '蓝桥杯全国软件和信息技术专业人才大赛' },
      { image: '/assets/banners/58bb4bc4a1330880fd9300a42f0aee7d.jpg', title: '挑战杯全国大学生课外学术科技作品竞赛', keyword: '课外学术科技作品竞赛' },
      { image: '/assets/banners/a6ad261507aedd2d11af5e93a52622ab.jpg', title: '全国大学生信息安全竞赛', keyword: '全国大学生信息安全竞赛' },
      { image: '/assets/banners/c30b7b01ce30b9947391cc9344adc7ec.jpg', title: '三创赛', keyword: '全国大学生电子商务' }
    ],
    // keyword = 赛事库中的确切名称片段，用于匹配赛事 ID 后跳详情
    recommends: [
      { image: '/assets/contest-covers/0d73e8b8d962588c159b2b1be694315b.jpg', name: '全国大学生信息安全竞赛', desc: 'CTF 攻防 · 网络安全实战', tag: '信息安全', keyword: '全国大学生信息安全竞赛' },
      { image: '/assets/contest-covers/3c6ab311f6b1513d9e58b6dbd71de5ea.jpg', name: '全国大学生数学建模竞赛', desc: '以数建模 · 以理服人', tag: '数学建模', keyword: '全国大学生数学建模竞赛' },
      { image: '/assets/contest-covers/5c246adb767ad205359f0a5325405224.jpg', name: '全国大学生物联网设计竞赛', desc: '万物互联 · 智创未来', tag: '物联网', keyword: '全国大学生物联网设计竞赛' },
      { image: '/assets/contest-covers/7c3b676dec0ea6a2a5efd034f2c0aac2.jpg', name: '全国大学生计算机设计大赛', desc: '数字创意 · 设计创新', tag: '计算机设计', keyword: '计算机设计大赛' },
      { image: '/assets/contest-covers/7d4703072eb8c00e0ac382e1afbbf103.jpg', name: 'CCPC 中国大学生程序设计竞赛', desc: '以算法会友 · 以实力争锋', tag: '算法竞赛', keyword: '' },
      { image: '/assets/contest-covers/7f20fde16648a56a944405a39bba7d19.jpg', name: '挑战杯全国大学生课外学术科技作品竞赛', desc: '科技创新的"奥林匹克"', tag: '科技创新', keyword: '课外学术科技作品竞赛' },
      { image: '/assets/contest-covers/d4f99304fb6591486b9a8faa54df11e2.jpg', name: 'ACM-ICPC 国际大学生程序设计竞赛', desc: '算法巅峰 · 全球高校对决', tag: '算法竞赛', keyword: 'ACM-ICPC' },
      { image: '/assets/contest-covers/ef07e34da90ebebd7de87ae41b8d4d98.jpg', name: '全国大学生智能汽车竞赛', desc: '智能驾驶 · 极速竞技', tag: '智能汽车', keyword: '全国大学生智能汽车竞赛' }
    ]
  },

  onLoad() {
    this.loadAll();
  },

  onShow() {
    const tabBar = this.getTabBar && this.getTabBar();
    if (tabBar) tabBar.setData({ active: 0 });
    const profile = getProfile();
    this.setData({
      profile,
      isTeacher: isTeacher(),
      isVerified: isVerified(),
      showAuthTip: !!profile && !isVerified()
    });
    if (isTeacher()) this.loadTeacherData();
    if (isVerified()) this.loadTodoTasks();
  },

  onPullDownRefresh() {
    this.loadAll().then(() => wx.stopPullDownRefresh());
  },

  async loadAll() {
    this.setData({ loading: true });

    const profile = getProfile();
    this.setData({
      profile,
      isTeacher: isTeacher(),
      isVerified: isVerified(),
      showAuthTip: !!profile && !isVerified()
    });

    await Promise.all([this.loadAnnouncements(), this.loadContestTotal()]);
    if (isTeacher()) await this.loadTeacherData();
    if (isVerified()) await this.loadTodoTasks();

    this.setData({ loading: false });
  },

  async loadAnnouncements() {
    try {
      const res = await announce.list({ page: 1, size: 50 });
      const list = (res.list || [])
        .filter((a) => a.publisherRole === 'admin')
        .slice(0, 3)
        .map((a) => Object.assign({}, a, { timeText: fromNow(a.createdAt) }));
      this.setData({ announcements: list });
    } catch (e) {
      this.setData({ announcements: [] });
    }
  },

  /** 赛事总数（底部浮窗展示用）+ 给海报和推荐赛事匹配赛事库 ID */
  async loadContestTotal() {
    try {
      const res = await contest.list({ page: 1, size: 200 });
      const all = res.list || [];
      const matchId = (keyword) => {
        if (!keyword) return '';
        // 优先完全匹配，其次包含匹配
        const hit = all.find((c) => c.name === keyword) || all.find((c) => (c.name || '').indexOf(keyword) >= 0);
        return hit ? hit._id || '' : '';
      };
      this.setData({
        contestTotal: res.total || 0,
        banners: this.data.banners.map((b) => Object.assign({}, b, { contestId: matchId(b.keyword) })),
        recommends: this.data.recommends.map((r) => Object.assign({}, r, { contestId: matchId(r.keyword) }))
      });
    } catch (e) {
      this.setData({ contestTotal: 0 });
    }
  },

  /** 学生待完成的学习任务数 */
  async loadTodoTasks() {
    try {
      const res = await learn.taskList({ page: 1, size: 50 });
      const list = res.list || [];
      const todo = list.filter((t) => t.myStatus === 'todo' || t.myStatus === 'returned');
      this.setData({ todoTaskCount: todo.length });
    } catch (e) {
      this.setData({ todoTaskCount: 0 });
    }
  },

  /** 教师：实名认证待审核数 */
  async loadTeacherData() {
    try {
      const pending = await auth.pendingList({ status: 'pending', page: 1, size: 1 });
      this.setData({ pendingCount: pending.total || 0 });
    } catch (e) {
      /* 教师数据加载失败不影响主流程 */
    }
  },

  // ===== 公告 =====
  openAnno(e) {
    // 全屏详情页（pkgWork/announce/detail），替代原底部小弹层
    wx.navigateTo({ url: '/pkgWork/announce/detail?id=' + e.currentTarget.dataset.id });
  },

  goAnnounceList() {
    wx.navigateTo({ url: '/pkgWork/announce/list' });
  },

  // ===== 跳转 =====
  goLogin() {
    wx.navigateTo({ url: '/pkgAuth/login/login' });
  },

  goRealname() {
    wx.navigateTo({ url: '/pkgAuth/realname/realname' });
  },

  goContest() {
    wx.switchTab({ url: '/pages/contest/contest' });
  },

  goLearn() {
    wx.switchTab({ url: '/pages/learn/learn' });
  },

  goMine() {
    wx.switchTab({ url: '/pages/mine/mine' });
  },

  goPublishAnnounce() {
    wx.navigateTo({ url: '/pkgWork/announce/publish' });
  },

  goPublishTask() {
    wx.navigateTo({ url: '/pkgWork/task/publish' });
  },

  goManageContest() {
    wx.navigateTo({ url: '/pkgContest/manage/manage' });
  },

  goWriteLog() {
    wx.navigateTo({ url: '/pkgWork/log/edit' });
  },

  /** 海报 / 推荐赛事统一跳转：匹配到赛事就进介绍页，否则降级到竞赛库 */
  goContestDetail(item) {
    if (item && item.contestId) {
      wx.navigateTo({ url: '/pages/contest/detail/detail?id=' + item.contestId });
      return;
    }
    wx.switchTab({ url: '/pages/contest/contest' });
  },

  onBannerTap(e) {
    const index = Number(e.currentTarget.dataset.index);
    this.goContestDetail(this.data.banners[index]);
  },

  onRecommendTap(e) {
    const index = Number(e.currentTarget.dataset.index);
    this.goContestDetail(this.data.recommends[index]);
  },

  onShareAppMessage() {
    return {
      title: '计科创新中心 · 计算机能力个性化培养平台',
      path: '/pages/index/index'
    };
  },


  /** 点击涟漪：把触点交给 tap-ripple 组件播放 */
  onTapFx(e) {
    const fx = this.selectComponent('#tapFx');
    if (fx) fx.show(e);
  }
});

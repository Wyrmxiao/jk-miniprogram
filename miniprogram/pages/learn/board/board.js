// pages/learn/board/board.js —— 学习任务 / 班级公告 / 学习记录（从「学习」页点进来）
const { learn, announce } = require('../../../services/index');
const { isTeacher, isVerified } = require('../../../utils/auth');
const { fromNow } = require('../../../utils/util');

const TITLES = {
  task: '学习任务',
  notice: '班级公告',
  log: '学习记录'
};

/** 提交状态文案 */
const SUB_TEXT = {
  todo: '待完成',
  submitted: '已提交',
  reviewed: '已批阅',
  returned: '退回重做'
};

Page({
  data: {
    kind: 'task',
    title: '学习任务',
    loading: true,
    isTeacher: false,
    isVerified: false,
    keyboardUp: false,

    // 任务
    tasks: [],
    // 记录
    logs: [],
    // 班级公告（老师发布）
    classNotices: [],
    SUB_TEXT,

    // 弹层：提交 / 批阅 / 查看提交
    showSubmit: false,
    showReview: false,
    submitForm: { taskId: '', content: '', title: '' },
    reviewForm: { id: '', kind: 'log', comment: '', status: 'reviewed' },

    // 教师查看某任务的提交
    activeTask: null,
    submissions: []
  },

  onLoad(options) {
    const type = options && options.type;
    const kind = TITLES[type] ? type : 'task';
    this.setData({ kind, title: TITLES[kind] });
    wx.setNavigationBarTitle({ title: TITLES[kind] });
  },

  onShow() {
    this.setData({ isVerified: isVerified(), isTeacher: isTeacher() });
    this.load();
  },

  onPullDownRefresh() {
    this.load().then(() => wx.stopPullDownRefresh());
  },

  /** 按当前板块加载数据 */
  async load() {
    if (!isVerified()) {
      this.setData({ loading: false, tasks: [], logs: [], classNotices: [] });
      return;
    }
    this.setData({ loading: true });
    const kind = this.data.kind;
    try {
      if (kind === 'task') {
        const res = await learn.taskList({ page: 1, size: 50 });
        this.setData({ tasks: res.list || [], loading: false });
      } else if (kind === 'log') {
        const res = await learn.logList({ page: 1, size: 30 });
        this.setData({ logs: res.list || [], loading: false });
      } else if (kind === 'notice') {
        const res = await announce.list({ page: 1, size: 50 });
        const list = (res.list || [])
          .filter((a) => a.publisherRole === 'teacher')
          .map((a) => Object.assign({}, a, { timeText: fromNow(a.createdAt) }));
        this.setData({ classNotices: list, loading: false });
      } else {
        this.setData({ loading: false });
      }
    } catch (e) {
      this.setData({ loading: false });
    }
  },

  openClassNotice(e) {
    wx.navigateTo({ url: '/pkgWork/announce/detail?id=' + e.currentTarget.dataset.id });
  },

  goRealname() {
    wx.navigateTo({ url: '/pkgAuth/realname/realname' });
  },

  // ============ 教师：布置任务（独立页面） ============
  goPublishTask() {
    wx.navigateTo({ url: '/pkgWork/task/publish' });
  },

  // ============ 教师：发布班级公告（独立页面） ============
  goPublishAnnounce() {
    wx.navigateTo({ url: '/pkgWork/announce/publish' });
  },

  // ============ 教师：查看提交并批阅 ============
  async openSubmissions(e) {
    const id = e.currentTarget.dataset.id;
    try {
      const res = await learn.taskDetail({ id });
      this.setData({ activeTask: res, submissions: res.submissions || [] });
    } catch (err) {
      /* 已在 request 层提示 */
    }
  },

  closeSubmissions() {
    this.setData({ activeTask: null, submissions: [] });
  },

  openReview(e) {
    const { id, kind } = e.currentTarget.dataset;
    this.setData({
      showReview: true,
      reviewForm: { id, kind: kind || 'submission', comment: '', status: 'reviewed' }
    });
  },

  closeReview() {
    this.setData({ showReview: false });
  },

  onReviewInput(e) {
    this.setData({ 'reviewForm.comment': e.detail.value });
  },

  onReviewStatus(e) {
    this.setData({ 'reviewForm.status': e.currentTarget.dataset.value });
  },

  async submitReview() {
    const f = this.data.reviewForm;
    if (f.kind === 'log') {
      await learn.commentLog({ id: f.id, comment: f.comment });
    } else {
      await learn.reviewSubmission({ id: f.id, comment: f.comment, status: f.status });
    }
    wx.showToast({ title: '已提交', icon: 'success' });
    this.setData({ showReview: false });
    this.load();
    if (this.data.activeTask) {
      const res = await learn.taskDetail({ id: this.data.activeTask._id });
      this.setData({ submissions: res.submissions || [] });
    }
  },

  async closeActiveTask() {
    if (!this.data.activeTask) return;
    await learn.closeTask({ id: this.data.activeTask._id });
    wx.showToast({ title: '任务已关闭', icon: 'success' });
    this.setData({ activeTask: null, submissions: [] });
    this.load();
  },

  // ============ 学生：提交作业 ============
  openSubmit(e) {
    const { id, title } = e.currentTarget.dataset;
    this.setData({
      showSubmit: true,
      submitForm: { taskId: id, title, content: '' }
    });
  },

  closeSubmit() {
    this.setData({ showSubmit: false });
  },

  onSubmitInput(e) {
    this.setData({ 'submitForm.content': e.detail.value });
  },

  async submitMyWork() {
    const f = this.data.submitForm;
    if (!f.content.trim()) {
      wx.showToast({ title: '请填写完成情况', icon: 'none' });
      return;
    }
    await learn.submitTask({ taskId: f.taskId, content: f.content });
    wx.showToast({ title: '已提交', icon: 'success' });
    this.setData({ showSubmit: false });
    this.load();
  },

  // ============ 学习记录（独立页面：pkgWork/log/edit） ============
  goWriteLog() {
    wx.navigateTo({ url: '/pkgWork/log/edit' });
  },

  /** iOS 键盘弹起时隐藏底部按钮，避免被顶起 */
  onKeyboardHeightChange(e) {
    this.setData({ keyboardUp: (e.detail && e.detail.height || 0) > 0 });
  },

  /** 弹层占位：catchtap 阻止事件冒泡到遮罩 */
  noop() {},

  /** 点击涟漪：把触点交给 tap-ripple 组件播放 */
  onTapFx(e) {
    const fx = this.selectComponent('#tapFx');
    if (fx) fx.show(e);
  }
});

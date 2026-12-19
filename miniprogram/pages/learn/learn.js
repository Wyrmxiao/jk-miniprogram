// pages/learn/learn.js
const { learn, qa } = require('../../services/index');
const { isVerified } = require('../../utils/auth');

/**
 * 课程学习：与题库 14 个知识点一一对应，视频链接稍后填入 url 字段即可。
 * glyph 为海报上的简笔画符号，gradient 为海报配色。
 */
const COURSES = [
  { key: 'simulation', title: '模拟枚举', glyph: '⋯', desc: '穷举与模拟的解题思路', tag: '算法基础', colors: ['#3B5BFF', '#7C5CFF'], url: 'https://b23.tv/XaWhLDf' },
  { key: 'sort',       title: '排序',       glyph: '⇅', desc: '常见排序算法与复杂度', tag: '算法基础', colors: ['#2563EB', '#60A5FA'], url: '' },
  { key: 'binary',     title: '二分',       glyph: '⋔', desc: '二分查找与二分答案', tag: '算法基础', colors: ['#0891B2', '#22D3EE'], url: '' },
  { key: 'prefix',     title: '前缀和差分', glyph: '∑', desc: '区间求和与差分技巧', tag: '算法基础', colors: ['#7C3AED', '#C084FC'], url: '' },
  { key: 'twopointer', title: '双指针',     glyph: '⇆', desc: '碰撞指针与滑动窗口', tag: '算法基础', colors: ['#DB2777', '#F472B6'], url: '' },
  { key: 'greedy',     title: '贪心',       glyph: '◆', desc: '贪心策略与证明思路', tag: '核心算法', colors: ['#EA580C', '#FB923C'], url: '' },
  { key: 'recursion',  title: '递归分治',   glyph: '↻', desc: '递归、分治与回溯', tag: '核心算法', colors: ['#059669', '#34D399'], url: '' },
  { key: 'dp',         title: '动态规划',   glyph: '▦', desc: '状态定义与转移方程', tag: '核心算法', colors: ['#4F46E5', '#818CF8'], url: '' },
  { key: 'graph',      title: '图论',       glyph: '⬡', desc: '最短路、并查集与搜索', tag: '核心算法', colors: ['#0284C7', '#38BDF8'], url: '' },
  { key: 'tree',       title: '树',         glyph: '♣', desc: '二叉树、遍历与树上 DP', tag: '核心算法', colors: ['#15803D', '#4ADE80'], url: '' },
  { key: 'ds',         title: '数据结构',   glyph: '▤', desc: '栈、队列、堆与哈希表', tag: '核心算法', colors: ['#B45309', '#FBBF24'], url: '' },
  { key: 'string',     title: '字符串',     glyph: 'Aa', desc: '字符串匹配与处理技巧', tag: '进阶专题', colors: ['#9333EA', '#E879F9'], url: '' },
  { key: 'search',     title: '搜索',       glyph: '⌕', desc: 'DFS、BFS 与剪枝', tag: '进阶专题', colors: ['#0D9488', '#2DD4BF'], url: '' },
  { key: 'math',       title: '数学',       glyph: 'π', desc: '数论、组合与位运算', tag: '进阶专题', colors: ['#DC2626', '#F87171'], url: '' }
].map((c) => Object.assign({}, c, {
  gradient: `linear-gradient(135deg, ${c.colors[0]} 0%, ${c.colors[1]} 100%)`
}));

Page({
  data: {
    isVerified: false,

    // 课程学习
    courses: COURSES,
    courseKeyword: '',
    filteredCourses: COURSES,
    courseCount: COURSES.length,

    // 算法训练入口
    algoStat: null,
    // 学习问答入口
    qaStat: null
  },

  onShow() {
    const tabBar = this.getTabBar && this.getTabBar();
    if (tabBar) tabBar.setData({ active: 1 });
    this.setData({ isVerified: isVerified() });
    this.loadAlgoStat();
    this.loadQaStat();
  },

  /** 问答入口状态（静默，失败不提示） */
  async loadQaStat() {
    if (!isVerified()) {
      this.setData({ qaStat: null });
      return;
    }
    try {
      const s = await qa.stats();
      this.setData({ qaStat: { open: s.open || 0, mine: s.mine || 0 } });
    } catch (e) {
      this.setData({ qaStat: null });
    }
  },

  /** 算法训练入口状态（静默，失败不提示） */
  async loadAlgoStat() {
    if (!isVerified()) {
      this.setData({ algoStat: null });
      return;
    }
    try {
      const s = await learn.algoStats({});
      this.setData({
        algoStat: {
          streak: s.streak || 0,
          total: s.total || 0,
          todayDone: !!(s.byDate && s.byDate[this.bjToday()])
        }
      });
    } catch (e) {
      this.setData({ algoStat: null });
    }
  },

  bjToday() {
    return new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
  },

  goAlgo() {
    wx.navigateTo({ url: '/pages/algo/algo' });
  },

  goQa() {
    wx.navigateTo({ url: '/pages/learn/qa' });
  },

  /** 学习任务 / 班级公告 / 学习记录 → 独立页面 */
  goBoard(e) {
    const type = e.currentTarget.dataset.type;
    wx.navigateTo({ url: '/pages/learn/board/board?type=' + type });
  },

  onPullDownRefresh() {
    this.loadAlgoStat();
    this.loadQaStat();
    wx.stopPullDownRefresh();
  },

  // ============ 课程学习 ============
  /** 搜索课程：匹配标题 / 描述 / 标签 / 知识点 key */
  onCourseSearch(e) {
    const kw = (e.detail.value || '').trim().toLowerCase();
    const list = kw
      ? COURSES.filter((c) =>
          [c.title, c.desc, c.tag, c.key].some((f) => (f || '').toLowerCase().indexOf(kw) >= 0)
        )
      : COURSES;
    this.setData({ courseKeyword: kw, filteredCourses: list });
  },

  clearCourseSearch() {
    this.setData({ courseKeyword: '', filteredCourses: COURSES });
  },

  goCourse(e) {
    const item = this.data.courses.filter((c) => c.key === e.currentTarget.dataset.key)[0];
    if (!item) return;
    if (!item.url) {
      wx.showToast({ title: '该课程视频即将上线', icon: 'none' });
      return;
    }
    const url = item.url;
    // 外部链接（B站等）：小程序不能内嵌播放，复制短链让用户在浏览器/B站打开
    if (/^https?:\/\//i.test(url)) {
      wx.setClipboardData({
        data: url,
        success: () => {
          wx.showModal({
            title: '观看课程视频',
            content: '视频链接已复制，请在浏览器或哔哩哔哩 App 中粘贴观看。',
            showCancel: false,
            confirmText: '知道了'
          });
        }
      });
      return;
    }
    // 内部小程序页面路径
    wx.navigateTo({ url });
  },

  goRealname() {
    wx.navigateTo({ url: '/pkgAuth/realname/realname' });
  },

  /** 点击涟漪：把触点交给 tap-ripple 组件播放 */
  onTapFx(e) {
    const fx = this.selectComponent('#tapFx');
    if (fx) fx.show(e);
  }
});

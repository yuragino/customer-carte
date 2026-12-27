import { getYearSettings } from "../common/year-selector.js";
import { getDocsByYear } from "../common/utils/firestore-utils.js";
import { setupAuth } from "../common/utils/auth-utils.js";
const COLLECTION_NAME = 'seijinshiki';
document.addEventListener('alpine:init', () => {
  Alpine.data('app', () => ({
    ...getYearSettings("seijinshiki"),
    customers: [],
    view: 'list', // 'list' | 'detail'
    currentIndex: 0,
    selectedImageUrl: null,

    async init() {
      setupAuth(this);
      this.initYearSelector();
      await this.load();
    },

    async load() {
      const all = await getDocsByYear(COLLECTION_NAME, this.selectedYear);
      this.customers = all
        .filter(c => c.basicInfo?.outfit === '振袖' && !c.isCanceled)
        .sort((a, b) => {
          // 来店順：時間の順 → 同時刻ならヘア→着付の人を後ろに
          const timeOrder = (a.toujitsuInfo?.schedule[0]?.start ?? '').localeCompare(b.toujitsuInfo?.schedule[0]?.start ?? '');
          if (timeOrder !== 0) return timeOrder;
          const aIsHairFirst = Number(a.toujitsuInfo?.schedule[0]?.type === 'hair');
          const bIsHairFirst = Number(b.toujitsuInfo?.schedule[0]?.type === 'hair');
          return aIsHairFirst - bIsHairFirst;
        });
      this.view = 'list';
      this.currentIndex = 0;
    },

    get currentCustomer() {
      return this.customers[this.currentIndex] || {
        basicInfo: { name: '' },
        media: { imageUrls: [], videoUrls: [] }
      };
    },

    openCustomer(index) {
      this.currentIndex = index;
      this.view = 'detail';
    },

    openImageModal(url) {
      this.selectedImageUrl = url;
    },

    prevCustomer() {
      if (this.customers.length === 0) return;
      this.currentIndex = this.currentIndex === 0 ? this.customers.length - 1 : this.currentIndex - 1;
    },

    nextCustomer() {
      if (this.customers.length === 0) return;
      this.currentIndex = this.currentIndex === this.customers.length - 1 ? 0 : this.currentIndex + 1;
    },

    extractYouTubeId(url) {
      const match = url.match(/[?&]v=([^&#]+)/) || url.match(/youtu\.be\/([^&#]+)/);
      return match ? match[1] : '';
    },

    getLinkType(url) {
      if (!url) return null;
      if (/youtube\.com|youtu\.be/.test(url)) return 'youtube';
      if (/tiktok\.com/.test(url)) return 'tiktok';
      if (/instagram\.com/.test(url)) return 'instagram';
      return 'other';
    },

    // TikTok/Instagramの埋め込みウィジェットは、リンクが切り替わるたびに再実行しないと描画されない
    renderEmbed() {
      const type = this.getLinkType(this.currentCustomer.media.youtubeLink);
      this.$nextTick(() => {
        if (type === 'tiktok') {
          this.loadEmbedScript('https://www.tiktok.com/embed.js');
        } else if (type === 'instagram') {
          if (window.instgrm) {
            window.instgrm.Embeds.process();
          } else {
            this.loadEmbedScript('https://www.instagram.com/embed.js');
          }
        }
      });
    },

    loadEmbedScript(src) {
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      document.body.appendChild(script);
    }

  }));
});

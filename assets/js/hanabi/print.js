import { doc, getDoc } from "https://www.gstatic.com/firebasejs/12.2.1/firebase-firestore.js";
import { db } from '../common/firebase-config.js';
import { formatTime, formatYen } from '../common/utils/format-utils.js';
import { setupAuth } from "../common/utils/auth-utils.js";
import { calculateCustomerPayment } from "../common/utils/calc-utils.js";
import { loadPriceConfig, DEFAULT_PRICES } from "../common/utils/price-config-utils.js";
const COLLECTION_NAME = 'fireworks';
const CONFIG_COLLECTION_NAME = 'fireworks_config';
document.addEventListener('alpine:init', () => {
  Alpine.data('printView', () => ({
    formatTime,
    formatYen,
    // ===== State =====
    loaded: false,
    error: null,
    formData: {
      representative: { checkpoints: {} },
      femaleCount: 0, maleCount: 0,
      customers: [],
    },
    prices: { ...DEFAULT_PRICES },

    // ===== 料金関係（form.jsと同じ計算ロジックを利用） =====
    calculateCustomerPrepayment(customer) {
      return calculateCustomerPayment(this, customer, 'prepayment');
    },
    calculateCustomerOnSitePayment(customer) {
      return calculateCustomerPayment(this, customer, 'onSite');
    },
    calculateCustomerOnSitePaymentAdjusted(customer) {
      return calculateCustomerPayment(this, customer, 'onSiteAdjusted', true);
    },
    get totalPrepayment() {
      if (this.formData.representative.reservationMethod === null) return 0;
      return this.formData.customers.reduce((total, c) => total + this.calculateCustomerPrepayment(c), 0);
    },
    get totalOnSitePayment() {
      return this.formData.customers.reduce((total, c) => total + this.calculateCustomerOnSitePayment(c), 0);
    },
    get totalOnSitePaymentAdjusted() {
      return this.formData.customers.reduce((total, c) => total + this.calculateCustomerOnSitePaymentAdjusted(c), 0);
    },

    // ===== Initialization =====
    async init() {
      setupAuth(this);
      const params = new URLSearchParams(window.location.search);
      const docId = params.get('docId');
      if (!docId) {
        this.error = '予約IDが指定されていません。';
        return;
      }
      await this.load(docId);
    },

    async load(docId) {
      try {
        const docSnap = await getDoc(doc(db, COLLECTION_NAME, docId));
        if (docSnap.exists()) {
          this.formData = docSnap.data();
          this.prices = await loadPriceConfig(CONFIG_COLLECTION_NAME, this.formData.eventYear);
          this.loaded = true;
        } else {
          this.error = '指定された予約データが見つかりませんでした。';
        }
      } catch (error) {
        console.error('Error loading document:', error);
        this.error = 'データの読み込み中にエラーが発生しました。';
      }
    },

    // ===== Helper Functions =====
    getCheckpointLabel(key) {
      const labels = {
        rentalPage: '浴衣レンタルページ',
        footwearBag: '履物バッグ',
        price: '料金',
        location: '当店の場所',
        parking: '駐車場',
      };
      return labels[key] || key;
    },

  }));
});

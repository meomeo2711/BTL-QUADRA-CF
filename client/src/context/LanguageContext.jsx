import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';

const CACHE_KEY = 'quadra_auto_i18n_v2';
const LEGACY_CACHE_KEY = 'quadra_auto_i18n_v1';
const LANG_KEY = 'quadra_language';

const UI_KEYS = {
  vi: {
    pos: 'Bán hàng (POS)', tables: 'Sơ đồ bàn', orders: 'Đơn hàng', menu: 'Thực đơn',
    inventory: 'Kho & Nguyên liệu', stats: 'Thống kê & Báo cáo', settings: 'Cài đặt hệ thống',
    operations: 'Vận hành', management: 'Quản trị', shopTitle: 'QUADRA Coffee',
    language: 'Ngôn ngữ', vouchers: 'Voucher', createVoucher: 'Tạo voucher',
    voucherCode: 'Mã voucher', discountType: 'Loại giảm giá', percent: 'Phần trăm (%)',
    fixed: 'Số tiền cố định (₫)', discountValue: 'Giá trị giảm', minOrder: 'Đơn tối thiểu (₫)',
    active: 'Đang hoạt động', inactive: 'Đã tắt', used: 'Lượt sử dụng', action: 'Thao tác',
    save: 'Lưu', cancel: 'Hủy', apply: 'Áp dụng', remove: 'Gỡ mã', enterCode: 'Nhập mã voucher',
    subtotal: 'Tạm tính', discount: 'Giảm giá', total: 'Tổng', noVoucher: 'Chưa có voucher nào',
    invalidVoucher: 'Voucher không hợp lệ hoặc đã hết hạn', minOrderError: 'Đơn hàng chưa đạt giá trị tối thiểu',
    voucherApplied: 'Đã áp dụng voucher', deleteConfirm: 'Bạn có chắc muốn xóa voucher này?',
    search: 'Tìm kiếm món ăn, đồ uống...', all: 'Tất cả', emptyCart: 'Giỏ hàng trống',
    selectProduct: 'Chọn món bên trái để bắt đầu', dineIn: 'Ăn tại bàn', takeaway: 'Mang đi',
    delivery: 'Giao hàng', chooseTable: 'Chọn bàn', table: 'Bàn', customerName: 'Tên khách',
    phone: 'SĐT', address: 'Địa chỉ giao hàng', outOfStock: 'Hết hàng', addItem: 'Đã thêm',
    payment: 'Thanh toán', paymentMethod: 'Phương thức thanh toán', cash: 'Tiền mặt',
    transfer: 'Chuyển khoản', vietqr: 'VietQR', collect: 'CẦN THU', paySuccess: 'Thanh toán thành công',
    empty: 'Giỏ hàng đang trống', close: 'Đóng'
  },
  en: {
    pos: 'POS', tables: 'Tables', orders: 'Orders', menu: 'Menu', inventory: 'Inventory',
    stats: 'Reports & Analytics', settings: 'Settings', operations: 'Operations', management: 'Management',
    shopTitle: 'QUADRA Coffee', language: 'Language', vouchers: 'Vouchers', createVoucher: 'Create voucher',
    voucherCode: 'Voucher code', discountType: 'Discount type', percent: 'Percentage (%)',
    fixed: 'Fixed amount (₫)', discountValue: 'Discount value', minOrder: 'Minimum order (₫)',
    active: 'Active', inactive: 'Inactive', used: 'Used', action: 'Actions', save: 'Save',
    cancel: 'Cancel', apply: 'Apply', remove: 'Remove', enterCode: 'Enter voucher code',
    subtotal: 'Subtotal', discount: 'Discount', total: 'Total', noVoucher: 'No vouchers yet',
    invalidVoucher: 'Invalid or expired voucher', minOrderError: 'Order does not meet the minimum amount',
    voucherApplied: 'Voucher applied', deleteConfirm: 'Delete this voucher?',
    search: 'Search products...', all: 'All', emptyCart: 'Cart is empty',
    selectProduct: 'Select a product to start', dineIn: 'Dine-in', takeaway: 'Takeaway',
    delivery: 'Delivery', chooseTable: 'Choose table', table: 'Table', customerName: 'Customer name',
    phone: 'Phone', address: 'Delivery address', outOfStock: 'Out of stock', addItem: 'Added',
    payment: 'Payment', paymentMethod: 'Payment method', cash: 'Cash', transfer: 'Bank transfer',
    vietqr: 'VietQR', collect: 'AMOUNT DUE', paySuccess: 'Payment successful', empty: 'Cart is empty', close: 'Close'
  },
  zh: {
    pos: '收银台', tables: '桌位', orders: '订单', menu: '菜单', inventory: '库存',
    stats: '统计与报表', settings: '系统设置', operations: '运营', management: '管理',
    shopTitle: 'QUADRA Coffee', language: '语言', vouchers: '优惠券', createVoucher: '创建优惠券',
    voucherCode: '优惠券代码', discountType: '折扣类型', percent: '百分比 (%)',
    fixed: '固定金额 (₫)', discountValue: '折扣值', minOrder: '最低订单金额 (₫)',
    active: '启用', inactive: '已停用', used: '使用次数', action: '操作', save: '保存',
    cancel: '取消', apply: '应用', remove: '移除', enterCode: '输入优惠券代码',
    subtotal: '小计', discount: '折扣', total: '总计', noVoucher: '暂无优惠券',
    invalidVoucher: '优惠券无效或已过期', minOrderError: '订单未达到最低金额',
    voucherApplied: '优惠券已应用', deleteConfirm: '确定删除此优惠券吗？',
    search: '搜索商品...', all: '全部', emptyCart: '购物车为空',
    selectProduct: '选择商品以开始', dineIn: '堂食', takeaway: '外带', delivery: '配送',
    chooseTable: '选择桌位', table: '桌位', customerName: '顾客姓名', phone: '电话',
    address: '配送地址', outOfStock: '缺货', addItem: '已添加', payment: '付款',
    paymentMethod: '付款方式', cash: '现金', transfer: '银行转账', vietqr: 'VietQR',
    collect: '应收金额', paySuccess: '付款成功', empty: '购物车为空', close: '关闭'
  },
  ko: {
    pos: 'POS 판매', tables: '테이블', orders: '주문', menu: '메뉴', inventory: '재고',
    stats: '통계 및 보고서', settings: '설정', operations: '운영', management: '관리',
    shopTitle: 'QUADRA Coffee', language: '언어', vouchers: '쿠폰', createVoucher: '쿠폰 만들기',
    voucherCode: '쿠폰 코드', discountType: '할인 유형', percent: '백분율 (%)',
    fixed: '고정 금액 (₫)', discountValue: '할인 값', minOrder: '최소 주문 금액 (₫)',
    active: '활성', inactive: '비활성', used: '사용 횟수', action: '작업', save: '저장',
    cancel: '취소', apply: '적용', remove: '제거', enterCode: '쿠폰 코드 입력',
    subtotal: '소계', discount: '할인', total: '합계', noVoucher: '쿠폰이 없습니다',
    invalidVoucher: '유효하지 않거나 만료된 쿠폰', minOrderError: '최소 주문 금액을 충족하지 않습니다',
    voucherApplied: '쿠폰 적용됨', deleteConfirm: '이 쿠폰을 삭제하시겠습니까?',
    search: '상품 검색...', all: '전체', emptyCart: '장바구니가 비어 있습니다',
    selectProduct: '상품을 선택하세요', dineIn: '매장 식사', takeaway: '포장', delivery: '배달',
    chooseTable: '테이블 선택', table: '테이블', customerName: '고객 이름', phone: '전화번호',
    address: '배달 주소', outOfStock: '품절', addItem: '추가됨', payment: '결제',
    paymentMethod: '결제 방법', cash: '현금', transfer: '계좌 이체', vietqr: 'VietQR',
    collect: '결제 금액', paySuccess: '결제 성공', empty: '장바구니가 비어 있습니다', close: '닫기'
  },
  ja: {
    pos: 'POS販売', tables: 'テーブル', orders: '注文', menu: 'メニュー', inventory: '在庫',
    stats: '統計・レポート', settings: '設定', operations: '運営', management: '管理',
    shopTitle: 'QUADRA Coffee', language: '言語', vouchers: 'クーポン', createVoucher: 'クーポン作成',
    voucherCode: 'クーポンコード', discountType: '割引タイプ', percent: 'パーセント (%)',
    fixed: '固定金額 (₫)', discountValue: '割引額', minOrder: '最低注文金額 (₫)',
    active: '有効', inactive: '無効', used: '使用回数', action: '操作', save: '保存',
    cancel: 'キャンセル', apply: '適用', remove: '削除', enterCode: 'クーポンコードを入力',
    subtotal: '小計', discount: '割引', total: '合計', noVoucher: 'クーポンはありません',
    invalidVoucher: '無効または期限切れのクーポン', minOrderError: '最低注文金額に達していません',
    voucherApplied: 'クーポンを適用しました', deleteConfirm: 'このクーポンを削除しますか？',
    search: '商品を検索...', all: 'すべて', emptyCart: 'カートは空です',
    selectProduct: '商品を選択してください', dineIn: '店内飲食', takeaway: 'テイクアウト',
    delivery: '配達', chooseTable: 'テーブルを選択', table: 'テーブル', customerName: 'お客様名',
    phone: '電話番号', address: '配達先住所', outOfStock: '在庫切れ', addItem: '追加しました',
    payment: '支払い', paymentMethod: '支払い方法', cash: '現金', transfer: '銀行振込',
    vietqr: 'VietQR', collect: 'お支払い金額', paySuccess: '支払い完了', empty: 'カートは空です', close: '閉じる'
  }
};

// Những chuỗi cần giữ chuẩn cố định (không để máy dịch lệch)
const LOCKED_DICT = {
  'QUADRA Coffee': { vi: 'QUADRA Coffee', en: 'QUADRA Coffee', zh: 'QUADRA Coffee', ko: 'QUADRA Coffee', ja: 'QUADRA Coffee' },
  'VietQR': { vi: 'VietQR', en: 'VietQR', zh: 'VietQR', ko: 'VietQR', ja: 'VietQR' },
  'POS': { vi: 'POS', en: 'POS', zh: 'POS', ko: 'POS', ja: 'POS' },
  'Sắp hết': { vi: 'Sắp hết', en: 'Low stock', zh: '即将缺货', ko: '부족', ja: '残りわずか' },
  'Bình thường': { vi: 'Bình thường', en: 'Normal', zh: '正常', ko: '보통', ja: '普通' },
  'Thịt lợn': { vi: 'Thịt lợn', en: 'Pork', zh: '猪肉', ko: '돼지고기', ja: '豚肉' },
  'Trà tứ bội': { vi: 'Trà tứ bội', en: 'Tetraploid oolong tea', zh: '四季乌龙茶', ko: '사계절 우롱차', ja: '四季烏龍茶' },
  'Lịch sử giao dịch': { vi: 'Lịch sử giao dịch', en: 'Transaction history', zh: '交易记录', ko: '거래 내역', ja: '取引履歴' },
  'Chưa có giao dịch nào': { vi: 'Chưa có giao dịch nào', en: 'No transactions yet', zh: '暂无交易记录', ko: '거래 내역이 없습니다', ja: '取引履歴はありません' },
  'Ghi chi': { vi: 'Ghi chi', en: 'Add expense', zh: '记支出', ko: '지출 기록', ja: '支出を記録' }
};

function loadCache() {
  try {
    localStorage.removeItem(LEGACY_CACHE_KEY);
    return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveCache(cache) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Bỏ qua nếu đầy bộ nhớ trình duyệt
  }
}

function looksTranslatable(text) {
  const t = text.trim();
  if (!t || t.length > 220) return false;
  if (/^[\d\s.,₫$€¥₩+-:/()%]+$/.test(t)) return false;
  if (/^[A-Z0-9_-]{1,8}$/.test(t)) return false;
  if (/^S\s*\/\s*M(\s*\/\s*L)?$/i.test(t)) return false;
  if (t.includes('@') || t.startsWith('http')) return false;
  return /\p{L}/u.test(t);
}

async function fetchAutoTranslate(text, targetLang) {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=vi&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(text)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Translate API failed');
  const data = await res.json();
  if (Array.isArray(data?.[0])) {
    return data[0].map((part) => part?.[0] || '').join('').trim();
  }
  return null;
}

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    const saved = localStorage.getItem(LANG_KEY);
    return UI_KEYS[saved] ? saved : 'vi';
  });
  const cacheRef = useRef(loadCache());
  const inflightRef = useRef(new Set());

  const setLanguage = (lang) => {
    const next = UI_KEYS[lang] ? lang : 'vi';
    localStorage.setItem(LANG_KEY, next);
    setLanguageState(next);
  };

  useEffect(() => {
    // Khi đang ở tiếng Việt (ngôn ngữ gốc của code), không chạy bộ quét dịch tự động để tránh dính chữ ngoại ngữ
    if (language === 'vi') {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
      let node;
      while ((node = walker.nextNode())) {
        if (node._origText) {
          const raw = node.nodeValue || '';
          const trimmed = raw.trim();
          if (trimmed && trimmed !== node._origText) {
            node.nodeValue = raw.replace(trimmed, node._origText);
          }
          delete node._origText;
        }
      }
      document.querySelectorAll('input[data-orig-placeholder], textarea[data-orig-placeholder]').forEach((el) => {
        el.setAttribute('placeholder', el.dataset.origPlaceholder);
        delete el.dataset.origPlaceholder;
      });
      return;
    }

    let cancelled = false;
    let isApplying = false;

    const getCachedTranslation = (sourceText, lang) => {
      if (LOCKED_DICT[sourceText]?.[lang]) {
        return LOCKED_DICT[sourceText][lang];
      }
      const entry = cacheRef.current[sourceText];
      if (entry && entry[lang]) {
        return entry[lang];
      }
      return null;
    };

    const storeTranslation = (sourceText, lang, translated) => {
      if (!translated) return;
      if (!cacheRef.current[sourceText]) {
        cacheRef.current[sourceText] = {};
      }
      cacheRef.current[sourceText][lang] = translated;
      saveCache(cacheRef.current);
    };

    const scanAndTranslate = async () => {
      if (cancelled || isApplying || language === 'vi') return;
      isApplying = true;

      const missingTexts = new Set();

      try {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
        let node;
        while ((node = walker.nextNode())) {
          const parent = node.parentElement;
          if (!parent) continue;
          const tag = parent.tagName;
          if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'CODE' || tag === 'PRE') continue;

          const raw = node.nodeValue || '';
          const trimmed = raw.trim();
          if (!trimmed) continue;

          if (!node._origText) {
            if (!looksTranslatable(trimmed)) continue;
            node._origText = trimmed;
          }

          const orig = node._origText;
          const cached = getCachedTranslation(orig, language);
          if (cached && trimmed !== cached) {
            node.nodeValue = raw.replace(trimmed, cached);
          } else if (!cached) {
            missingTexts.add(orig);
          }
        }

        document.querySelectorAll('input[placeholder], textarea[placeholder]').forEach((el) => {
          const cur = (el.getAttribute('placeholder') || '').trim();
          if (!cur) return;
          if (!el.dataset.origPlaceholder && looksTranslatable(cur)) {
            el.dataset.origPlaceholder = cur;
          }
          const origPh = el.dataset.origPlaceholder;
          if (!origPh) return;

          const cachedPh = getCachedTranslation(origPh, language);
          if (cachedPh && cur !== cachedPh) {
            el.setAttribute('placeholder', cachedPh);
          } else if (!cachedPh) {
            missingTexts.add(origPh);
          }
        });
      } finally {
        isApplying = false;
      }

      if (missingTexts.size === 0) return;

      const batch = Array.from(missingTexts).slice(0, 40);
      let updatedAny = false;

      await Promise.all(
        batch.map(async (src) => {
          const key = `${language}::${src}`;
          if (inflightRef.current.has(key)) return;
          inflightRef.current.add(key);
          try {
            const translated = await fetchAutoTranslate(src, language);
            if (!cancelled && translated) {
              storeTranslation(src, language, translated);
              updatedAny = true;
            }
          } catch {
            // Bỏ qua nếu lỗi mạng
          } finally {
            inflightRef.current.delete(key);
          }
        })
      );

      if (!cancelled && updatedAny) {
        scanAndTranslate();
      }
    };

    scanAndTranslate();
    const timer = setTimeout(scanAndTranslate, 150);
    const observer = new MutationObserver(() => {
      clearTimeout(timer);
      setTimeout(scanAndTranslate, 80);
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });

    return () => {
      cancelled = true;
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [language]);

  const value = useMemo(() => ({
    language,
    setLanguage,
    t: (key) => UI_KEYS[language]?.[key] || UI_KEYS.vi[key] || key,
    clearTranslationCache: () => {
      localStorage.removeItem(CACHE_KEY);
      localStorage.removeItem(LEGACY_CACHE_KEY);
      cacheRef.current = {};
    }
  }), [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage phải nằm trong LanguageProvider');
  return ctx;
};
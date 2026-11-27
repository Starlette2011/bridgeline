/* Labels for quick replies, task types and notice categories, in each interface language. */
(function () {
  const L = window.BL_I18N;
  const set = (lang, intents, types, cats) => {
    const o = {};
    ['custom', 'confirm', 'decline', 'question', 'extension', 'help_paying', 'interpreter'].forEach((k, i) => (o['i_' + k] = intents[i]));
    ['sign', 'pay', 'rsvp', 'bring', 'submit', 'attend', 'online', 'other'].forEach((k, i) => (o['type_' + k] = types[i]));
    ['permission_slip', 'deadline', 'event', 'payment', 'health', 'policy', 'meeting', 'transportation', 'other'].forEach((k, i) => (o['cat_' + k] = cats[i]));
    Object.assign(L[lang], o);
  };
  set('en',
    ['Custom message', 'We will do it / confirm', 'We cannot take part', 'I have a question', 'I need more time', 'I need help paying', 'I need an interpreter / translation'],
    ['sign', 'pay', 'RSVP', 'bring', 'turn in', 'attend', 'online', 'other'],
    ['permission slip', 'deadline', 'event', 'payment', 'health', 'policy', 'meeting', 'transportation', 'other']);
  set('es',
    ['Mensaje personalizado', 'Lo haremos / confirmamos', 'No podemos participar', 'Tengo una pregunta', 'Necesito más tiempo', 'Necesito ayuda para pagar', 'Necesito un intérprete / traducción'],
    ['firmar', 'pagar', 'confirmar asistencia', 'llevar', 'entregar', 'asistir', 'en línea', 'otro'],
    ['permiso', 'fecha límite', 'evento', 'pago', 'salud', 'política', 'reunión', 'transporte', 'otro']);
  set('zh',
    ['自定义消息', '我们会照做 / 确认', '我们无法参加', '我有一个问题', '我需要更多时间', '我需要付款方面的帮助', '我需要口译 / 翻译'],
    ['签字', '付款', '回复确认', '携带', '提交', '参加', '在线办理', '其他'],
    ['许可单', '截止日期', '活动', '缴费', '健康', '政策', '会议', '交通', '其他']);
  set('vi',
    ['Tin nhắn tùy chỉnh', 'Chúng tôi sẽ làm / xác nhận', 'Chúng tôi không thể tham gia', 'Tôi có một câu hỏi', 'Tôi cần thêm thời gian', 'Tôi cần hỗ trợ chi phí', 'Tôi cần thông dịch viên / bản dịch'],
    ['ký', 'thanh toán', 'xác nhận tham dự', 'mang theo', 'nộp', 'tham dự', 'trực tuyến', 'khác'],
    ['giấy phép', 'hạn chót', 'sự kiện', 'thanh toán', 'sức khỏe', 'chính sách', 'cuộc họp', 'vận chuyển', 'khác']);
  set('ar',
    ['رسالة مخصصة', 'سنقوم بذلك / نؤكد', 'لا يمكننا المشاركة', 'لدي سؤال', 'أحتاج إلى مزيد من الوقت', 'أحتاج مساعدة في الدفع', 'أحتاج إلى مترجم / ترجمة'],
    ['وقّع', 'ادفع', 'أكّد الحضور', 'أحضر', 'سلّم', 'احضر', 'عبر الإنترنت', 'أخرى'],
    ['إذن', 'موعد نهائي', 'فعالية', 'دفع', 'صحة', 'سياسة', 'اجتماع', 'مواصلات', 'أخرى']);

  Object.assign(L.es, { demoBanner: 'Modo demo: funciona sin conexión solo en inglés. Agrega una clave de API para traducir.', demoBadge: 'Modo demo', aiBadge: 'IA activa', soonBanner: 'Vence pronto: {list}', due: 'Vence' });
  Object.assign(L.zh, { demoBanner: '演示模式：离线运行，仅支持英文。添加 API 密钥即可翻译。', demoBadge: '演示模式', aiBadge: 'AI 已开启', soonBanner: '即将到期：{list}', due: '截止' });
  Object.assign(L.vi, { demoBanner: 'Chế độ demo: chạy ngoại tuyến, chỉ tiếng Anh. Thêm khóa API để dịch.', demoBadge: 'Chế độ demo', aiBadge: 'AI bật', soonBanner: 'Sắp đến hạn: {list}', due: 'Hạn' });
  Object.assign(L.ar, { demoBanner: 'وضع تجريبي: يعمل دون اتصال بالإنجليزية فقط. أضف مفتاح API للترجمة.', demoBadge: 'وضع تجريبي', aiBadge: 'الذكاء الاصطناعي مفعّل', soonBanner: 'قريب الاستحقاق: {list}', due: 'الموعد' });
  Object.assign(L.es, { confidence: 'Confianza', lvl3: '3.er grado (más simple)', lvl5: '5.º grado', lvl8: '8.º grado' });
  Object.assign(L.zh, { confidence: '可信度', lvl3: '三年级（最简单）', lvl5: '五年级', lvl8: '八年级' });
  Object.assign(L.vi, { confidence: 'Độ tin cậy', lvl3: 'Lớp 3 (đơn giản nhất)', lvl5: 'Lớp 5', lvl8: 'Lớp 8' });
  Object.assign(L.ar, { confidence: 'درجة الثقة', lvl3: 'الصف الثالث (الأبسط)', lvl5: 'الصف الخامس', lvl8: 'الصف الثامن' });
  Object.assign(L.en, { demoBanner: 'Free mode: reads notices on your device and translates for free. Add an API key in Settings for the best quality.', demoBadge: 'Free mode', translating: 'Translating…', easy: 'Easy mode', showAll: 'Show everything' });
  Object.assign(L.es, { demoBanner: 'Modo gratuito: lee los avisos en tu dispositivo y los traduce gratis. Agrega una clave de API en Ajustes para mejor calidad.', demoBadge: 'Modo gratis', translating: 'Traduciendo…', easy: 'Modo fácil', showAll: 'Mostrar todo' });
  Object.assign(L.zh, { demoBanner: '免费模式：在你的设备上阅读通知并免费翻译。在设置中添加 API 密钥可获得最佳质量。', demoBadge: '免费模式', translating: '正在翻译…', easy: '简易模式', showAll: '显示全部' });
  Object.assign(L.vi, { demoBanner: 'Chế độ miễn phí: đọc thông báo trên thiết bị của bạn và dịch miễn phí. Thêm khóa API trong Cài đặt để có chất lượng tốt nhất.', demoBadge: 'Miễn phí', translating: 'Đang dịch…', easy: 'Chế độ dễ', showAll: 'Hiện tất cả' });
  Object.assign(L.ar, { demoBanner: 'الوضع المجاني: يقرأ الإشعارات على جهازك ويترجمها مجانًا. أضف مفتاح API في الإعدادات للحصول على أفضل جودة.', demoBadge: 'مجاني', translating: 'جارٍ الترجمة…', easy: 'الوضع السهل', showAll: 'عرض الكل' });
})();

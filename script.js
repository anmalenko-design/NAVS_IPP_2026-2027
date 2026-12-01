
document.addEventListener('DOMContentLoaded', () => {
    // Одразу при відкритті сторінки ховаємо зайві поля під обраний за замовчуванням тип фірми
    toggleFields();

     document.querySelectorAll('input[name="firmCategory"]').forEach(radio => {
        radio.addEventListener('change', toggleFields);
    });

    document.querySelectorAll('input[name="advSubType"]').forEach(radio => {
        radio.addEventListener('change', toggleFields);
    });

    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            switchTab(btn.getAttribute('data-target'), btn);
        });
    });

    document.getElementById('btnGenerate').addEventListener('click', generateDocs);
    document.getElementById('btnPrint').addEventListener('click', () => window.print());
    document.getElementById('btnWord').addEventListener('click', exportToWord);
});

// Визначення точного коду типу фірми: 'AO', 'AB', 'TOV', 'HYBRID' або null
function getResolvedFirmType() {
    const categoryRadio = document.querySelector('input[name="firmCategory"]:checked');
    if (!categoryRadio) return null;
    if (categoryRadio.value === 'ADV') {
        const subRadio = document.querySelector('input[name="advSubType"]:checked');
        return subRadio ? subRadio.value : 'ADV_UNSPECIFIED';
    }
    return categoryRadio.value; // 'TOV' або 'HYBRID'
}

function toggleFields() {
    const categoryRadio = document.querySelector('input[name="firmCategory"]:checked');
    const subTypeGroup = document.getElementById('advSubTypeGroup');
    const secondGroup = document.getElementById('secondFirmGroup');
    const barGroup = document.getElementById('barCouncilGroup');
    const label = document.getElementById('firmNameLabel');
    const firmInput = document.getElementById('firmName');
    // Стан при відкритті сторінки, коли ще нічого не обрано
    if (!categoryRadio) {
        subTypeGroup.classList.add('hidden');
        secondGroup.classList.add('hidden');
        barGroup.classList.add('hidden');
        label.innerText = 'Повне найменування юридичної фірми:';
        firmInput.placeholder = 'Оберіть формат фірми вище або введіть найменування';
        return;
    }
    const category = categoryRadio.value;
    if (category === 'ADV') {
        subTypeGroup.classList.remove('hidden');
        secondGroup.classList.add('hidden');
        barGroup.classList.remove('hidden');

         const subRadio = document.querySelector('input[name="advSubType"]:checked');
        if (subRadio && subRadio.value === 'AB') {
            label.innerText = 'Повне найменування Адвокатського бюро (АБ):';
            firmInput.placeholder = 'Адвокатське бюро «Правовий Захист»';
        } else if (subRadio && subRadio.value === 'AO') {
            label.innerText = 'Повне найменування Адвокатського об’єднання (АО):';
            firmInput.placeholder = 'Адвокатське об’єднання «Правовий Захист»';
        } else {
            label.innerText = 'Повне найменування адвокатського утворення (АО / АБ):';
            firmInput.placeholder = 'Адвокатське об’єднання «Правовий Захист»';
        }
    } else if (category === 'HYBRID') {
        subTypeGroup.classList.add('hidden');
        secondGroup.classList.remove('hidden');
        barGroup.classList.remove('hidden');
        label.innerText = 'Повне найменування Адвокатського об’єднання (АО):';
        firmInput.placeholder = 'Адвокатське об’єднання «Правовий Захист»';
    } else {
        // TOV
        subTypeGroup.classList.add('hidden');
        secondGroup.classList.add('hidden');
        barGroup.classList.add('hidden');
        label.innerText = 'Повне найменування юридичної компанії (ТОВ / ПП):';
        firmInput.placeholder = 'ТОВ «Юридична компанія «Правовий Консалтинг»';
    }
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

//// бере введений текст, або сірий placeholder, якщо поле не заповнювали
//function getVal(id) {
//    const el = document.getElementById(id);
//    return el.value.trim() || el.placeholder || '';
//}

function getSafeVal(id) {
    const el = document.getElementById(id);
    if (!el) return '';
    const rawValue = el.value.trim() || el.placeholder || '';
    return escapeHtml(rawValue);
}

function switchTab(tabId, activeBtn) {
    document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
    document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
    document.getElementById(tabId).classList.remove('hidden');
    activeBtn.classList.add('active');
}

// Безпечна підстановка змінних (2 проходи для вкладених модулів + захист від спецсимволів $)
function applyPlaceholders(templateStr, data) {
    let result = templateStr;
    for (let pass = 0; pass < 2; pass++) {
        for (const [key, value] of Object.entries(data)) {
            const regex = new RegExp(`{{${key}}}`, 'g');
            result = result.replace(regex, () => String(value));
        }
    }
    return result;
}

function generateDocs() {
    const resolvedType = getResolvedFirmType();
//    const selectedFirmRadio = document.querySelector('input[name="firmType"]:checked');
    // перевірка вибору форми фірми
    if (!resolvedType) {
        alert('Будь ласка, оберіть організаційно-правовий формат юридичної фірми.');
        document.getElementById('firmTypeGroup').scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
    }
    if (resolvedType === 'ADV_UNSPECIFIED') {
        alert('Будь ласка, уточніть форму адвокатського утворення: Адвокатське об’єднання (АО) або Адвокатське бюро (АБ).');
        document.getElementById('advSubTypeGroup').scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
    }
    const gdprSelect = document.getElementById('hasGdpr');
    const gdprValue = gdprSelect.value;
    // перевірка вибору GDPR до початку генерації
    if (gdprValue !== 'YES' && gdprValue !== 'NO') {
        alert('Будь ласка, зазначте, чи обробляє фірма персональні дані, на які поширюється GDPR (ЄС).');
        gdprSelect.scrollIntoView({ behavior: 'smooth', block: 'center' });
        gdprSelect.focus();
        return;
    }
    const hasGdpr = gdprValue === 'YES';

    // Для вибору текстових шаблонів AO та AB використовують спільний адвокатський модуль 'AO'
    const templateModuleKey = (resolvedType === 'AO' || resolvedType === 'AB') ? 'AO' : resolvedType;
//  const type = document.querySelector('input[name="firmType"]:checked').value;
    const firmName = getSafeVal('firmName');
    const secondFirmName = getSafeVal('secondFirmName');
    const BarPhone = getSafeVal('barPhone');


    const data = {
        FIRM_NAME: firmName,
        SECOND_FIRM_NAME: secondFirmName,
//        FULL_ENTITY_TITLE: type === 'HYBRID' ? `${firmName} та ${secondFirmName}` : firmName,
        FULL_ENTITY_TITLE: resolvedType === 'HYBRID' ? `${safeFirmName} та ${safeSecondFirmName}` : safeFirmName,
        CITY: getSafeVal('city'),
        HEAD_GRK: getSafeVal('headGrk'),
        HEAD_PHONE: getSafeVal('headPhone'),
        TECH_COORD: getSafeVal('techCoord'),
        TECH_PHONE: getSafeVal('techPhone'),
        LEGAL_COORD: getSafeVal('legalCoord'),
        BACKUP_CHANNEL: getSafeVal('backupChannel'),
        CLOUD_SYSTEMS: getSafeVal('cloudSystems'),
        BAR_PHONE: BarPhone,
        FORENSICS_CONTACT: getSafeVal('forensicsContact'),
        NDA_PENALTY: getSafeVal('ndaPenalty'),
        NDA_YEARS: getSafeVal('ndaYears'),
        // Гриф затвердження: тільки для AO — рішення зборів, для AB, TOV, HYBRID — наказ керівника
        APPROVAL_DOC: resolvedType === 'AO' ? 'Рішенням загальних зборів партнерів' : 'Наказом керівника',
//        APPROVAL_DOC: type === 'AO' ? 'Рішенням загальних зборів партнерів' : 'Наказом керівника',
        MODULE_SECTION: window.TEMPLATES.modules[templateModuleKey],
//        MODULE_SECTION: window.TEMPLATES.modules[type],
        GDPR_CLAUSE: hasGdpr ? window.TEMPLATES.gdpr.YES : window.TEMPLATES.gdpr.NO,
        CHECKLIST_MODULE: window.TEMPLATES.checklistModules[templateModuleKey],
//        CHECKLIST_MODULE: window.TEMPLATES.checklistModules[type],
        GDPR_CHECKLIST_NOTE: hasGdpr ? 'та підготувати повідомлення наглядовому органу за ст. 33 GDPR (дедлайн 72 год)' : '',
        BAR_CONTACT_ITEM: (resolvedType === 'AO' || resolvedType === 'AB' || resolvedType === 'HYBRID')
//        BAR_CONTACT_ITEM: (type === 'AO' || type === 'HYBRID')
            ? `<li><strong>Черговий представник Ради адвокатів регіону:</strong> ${BarPhone}</li>`
            : ''
    };
    document.getElementById('tabReg').innerHTML = applyPlaceholders(window.TEMPLATES.reglament, data);
    document.getElementById('tabApp1').innerHTML = applyPlaceholders(window.TEMPLATES.appendix1, data);
    document.getElementById('tabApp2').innerHTML = applyPlaceholders(window.TEMPLATES.appendix2, data);
    document.getElementById('tabApp3').innerHTML = applyPlaceholders(window.TEMPLATES.appendix3, data);
    document.getElementById('resultSection').classList.remove('hidden');
    document.getElementById('resultSection').scrollIntoView({ behavior: 'smooth' });
}

function exportToWord() {
    const content = document.getElementById('exportContainer').innerHTML;
    const header = "<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://w3.org'><head><meta charset='utf-8'><title>Регламент</title><style>body{font-family:'Times New Roman',serif;font-size:14pt;}table{width:100%;border-collapse:collapse;}th,td{border:1px solid black;padding:5px;}</style></head><body>";
    const footer = "</body></html>";
    const sourceHTML = header + content + footer;

    const blob = new Blob(['\ufeff', sourceHTML], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Reglament_Kiberbezpeka_Yurfirma.doc';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}
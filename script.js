//document.addEventListener('DOMContentLoaded', () => {
//    document.querySelectorAll('input[name="firmType"]').forEach(radio => {
//        radio.addEventListener('change', toggleFields);
//    });
//
//    document.querySelectorAll('.tab-btn').forEach(btn => {
//        btn.addEventListener('click', () => {
//            switchTab(btn.getAttribute('data-target'), btn);
//        });
//    });
//    document.getElementById('btnGenerate').addEventListener('click', generateDocs);
//    document.getElementById('btnPrint').addEventListener('click', () => window.print());
//    document.getElementById('btnWord').addEventListener('click', exportToWord);
//});

document.addEventListener('DOMContentLoaded', () => {
    // Одразу при відкритті сторінки ховаємо зайві поля під обраний за замовчуванням тип фірми
    toggleFields();

    document.querySelectorAll('input[name="firmType"]').forEach(radio => {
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

//function toggleFields() {
//    const type = document.querySelector('input[name="firmType"]:checked').value;
//    const secondGroup = document.getElementById('secondFirmGroup');
//    const barGroup = document.getElementById('barCouncilGroup');
//    const label = document.getElementById('firmNameLabel');
//
//    if (type === 'HYBRID') {
//        secondGroup.classList.remove('hidden');
//        barGroup.classList.remove('hidden');
//        label.innerText = 'Повне найменування Адвокатського об’єднання (АО):';
//    } else if (type === 'AO') {
//        secondGroup.classList.add('hidden');
//        barGroup.classList.remove('hidden');
//        label.innerText = 'Повне найменування АО / АБ:';
//    } else {
//        secondGroup.classList.add('hidden');
//        barGroup.classList.add('hidden');
//        label.innerText = 'Повне найменування юридичної компанії (ТОВ / ПП):';
//    }
//}

//function toggleFields() {
//    const type = document.querySelector('input[name="firmType"]:checked').value;
//    const secondGroup = document.getElementById('secondFirmGroup');
//    const barGroup = document.getElementById('barCouncilGroup');
//    const label = document.getElementById('firmNameLabel');
//    const firmInput = document.getElementById('firmName');
//
//    if (type === 'HYBRID') {
//        secondGroup.classList.remove('hidden');
//        barGroup.classList.remove('hidden');
//        label.innerText = 'Повне найменування Адвокатського об’єднання (АО):';
//        if (firmInput.value.includes('ТОВ')) {
//            firmInput.value = 'Адвокатське об’єднання «Правовий Захист»';
//        }
//    } else if (type === 'AO') {
//        secondGroup.classList.add('hidden');
//        barGroup.classList.remove('hidden');
//        label.innerText = 'Повне найменування АО / АБ:';
//        if (firmInput.value.includes('ТОВ')) {
//            firmInput.value = 'Адвокатське об’єднання «Правовий Захист»';
//        }
//    } else {
//        // Для ТОВ/ПП ховаємо і друге підприємство, і контакти Ради адвокатів
//        secondGroup.classList.add('hidden');
//        barGroup.classList.add('hidden');
//        label.innerText = 'Повне найменування юридичної компанії (ТОВ / ПП):';
//        if (firmInput.value.includes('Адвокатське')) {
//            firmInput.value = 'ТОВ «Юридична компанія „Правовий Консалтинг“»';
//        }
//    }
//}

function toggleFields() {
    const type = document.querySelector('input[name="firmType"]:checked').value;
    const secondGroup = document.getElementById('secondFirmGroup');
    const barGroup = document.getElementById('barCouncilGroup');
    const label = document.getElementById('firmNameLabel');
    const firmInput = document.getElementById('firmName');

    if (type === 'HYBRID') {
        secondGroup.classList.remove('hidden');
        barGroup.classList.remove('hidden');
        label.innerText = 'Повне найменування Адвокатського об’єднання (АО):';
        firmInput.placeholder = 'Адвокатське об’єднання «Правовий Захист»';
    } else if (type === 'AO') {
        secondGroup.classList.add('hidden');
        barGroup.classList.remove('hidden');
        label.innerText = 'Повне найменування АО / АБ:';
        firmInput.placeholder = 'Адвокатське об’єднання «Правовий Захист»';
    } else {
        secondGroup.classList.add('hidden');
        barGroup.classList.add('hidden');
        label.innerText = 'Повне найменування юридичної компанії (ТОВ / ПП):';
        firmInput.placeholder = 'ТОВ «Юридична компанія „Правовий Консалтинг“»';
    }
}

// бере введений текст, або сірий placeholder, якщо поле не заповнювали
function getVal(id) {
    const el = document.getElementById(id);
    return el.value.trim() || el.placeholder || '';
}

function switchTab(tabId, activeBtn) {
    document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
    document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
    document.getElementById(tabId).classList.remove('hidden');
    activeBtn.classList.add('active');
}

//function applyPlaceholders(templateStr, data) {
//    let result = templateStr;
//    for (const [key, value] of Object.entries(data)) {
//        const regex = new RegExp(`{{${key}}}`, 'g');
//        result = result.replace(regex, value);
//    }
//    return result;
//}

function applyPlaceholders(templateStr, data) {
    let result = templateStr;
    // Виконуємо 2 проходи, щоб заповнити змінні всередині вкладених модулів (наприклад, BAR_PHONE)
    for (let pass = 0; pass < 2; pass++) {
        for (const [key, value] of Object.entries(data)) {
            const regex = new RegExp(`{{${key}}}`, 'g');
            result = result.replace(regex, value);
        }
    }
    return result;
}

function generateDocs() {
    const type = document.querySelector('input[name="firmType"]:checked').value;
//    const firmName = document.getElementById('firmName').value.trim();
//    const secondFirmName = document.getElementById('secondFirmName').value.trim();
    const firmName = getVal('firmName');
    const secondFirmName = getVal('secondFirmName');
    const hasGdpr = document.getElementById('hasGdpr').value === 'YES';

    const data = {
        FIRM_NAME: firmName,
        SECOND_FIRM_NAME: secondFirmName,
        FULL_ENTITY_TITLE: type === 'HYBRID' ? `${firmName} та ${secondFirmName}` : firmName,
        APPROVAL_DOC: type === 'AO' ? 'Рішенням загальних зборів партнерів' : 'Наказом керівника',
//        CITY: document.getElementById('city').value.trim(),
//        HEAD_GRK: document.getElementById('headGrk').value.trim(),
//        HEAD_PHONE: document.getElementById('headPhone').value.trim(),
//        TECH_COORD: document.getElementById('techCoord').value.trim(),
//        TECH_PHONE: document.getElementById('techPhone').value.trim(),
//        LEGAL_COORD: document.getElementById('legalCoord').value.trim(),
//        BACKUP_CHANNEL: document.getElementById('backupChannel').value.trim(),
//        CLOUD_SYSTEMS: document.getElementById('cloudSystems').value.trim(),
//        BAR_PHONE: document.getElementById('barPhone').value.trim(),
//        FORENSICS_CONTACT: document.getElementById('forensicsContact').value.trim(),
//        NDA_PENALTY: document.getElementById('ndaPenalty').value.trim(),
//        NDA_YEARS: document.getElementById('ndaYears').value.trim(),
    CITY: getVal('city'),
    HEAD_GRK: getVal('headGrk'),
    HEAD_PHONE: getVal('headPhone'),
    TECH_COORD: getVal('techCoord'),
    TECH_PHONE: getVal('techPhone'),
    LEGAL_COORD: getVal('legalCoord'),
    BACKUP_CHANNEL: getVal('backupChannel'),
    CLOUD_SYSTEMS: getVal('cloudSystems'),
    BAR_PHONE: getVal('barPhone'),
    FORENSICS_CONTACT: getVal('forensicsContact'),
    NDA_PENALTY: getVal('ndaPenalty'),
    NDA_YEARS: getVal('ndaYears'),
//
        MODULE_SECTION: window.TEMPLATES.modules[type],
        GDPR_CLAUSE: hasGdpr ? window.TEMPLATES.gdpr.YES : window.TEMPLATES.gdpr.NO,
        CHECKLIST_MODULE: window.TEMPLATES.checklistModules[type],
        GDPR_CHECKLIST_NOTE: hasGdpr ? 'та підготувати повідомлення наглядовому органу за ст. 33 GDPR (дедлайн 72 год)' : '',
        BAR_CONTACT_ITEM: (type === 'AO' || type === 'HYBRID')
//            ? `<li><strong>Черговий представник Ради адвокатів регіону:</strong> ${document.getElementById('barPhone').value.trim()}</li>`
            ? `<li><strong>Черговий представник Ради адвокатів регіону:</strong> ${getVal('barPhone')}</li>`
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
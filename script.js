

// =====================================================
// КОНТРОЛЬ ПІДТВЕРДЖЕННЯ ПОЛІВ АНКЕТИ
// =====================================================

function getActiveReviewFields() {
    return [
        ...document.querySelectorAll(
            '[data-review-required="true"]'
        )
    ].filter(el => {
        // Виключаємо поля, приховані разом із батьківським блоком
        if (el.closest('.hidden')) return false;

        // Виключаємо поля, які фактично не відображаються
        if (el.getClientRects().length === 0) return false;

        return true;
    });
}


// Отримання зрозумілої назви поля
function getReviewFieldLabel(el) {
    const group = el.closest('.form-group');

    if (group) {
        const label = group.querySelector('label');
        if (label) return label.textContent.trim();
    }

    return el.dataset.reviewLabel || el.id;
}


// Відображення стану конкретного поля
function updateFieldReviewUI(el) {
    const review = el.parentElement.querySelector(
        `.field-review[data-for="${el.id}"]`
    );

    if (!review) return;

    const status = review.querySelector('.field-review-status');
    const button = review.querySelector('.field-review-btn');

    if (el.dataset.reviewed === 'true') {
        status.textContent = '✓ Перевірено';
        status.className = 'field-review-status reviewed';
        button.textContent = 'Підтверджено';
        button.classList.add('is-reviewed');
    } else {
        status.textContent = 'Не перевірено';
        status.className = 'field-review-status pending';
        button.textContent = 'Підтвердити';
        button.classList.remove('is-reviewed');
    }
}


// Створення елементів підтвердження
function initFieldReview() {
    const fields = document.querySelectorAll(
        '[data-review-required="true"]'
    );

    fields.forEach(el => {
        // Не створюємо повторно елементи та обробники
        if (el.dataset.reviewInitialized === 'true') return;

        el.dataset.reviewInitialized = 'true';
        el.dataset.reviewed = 'false';

        const review = document.createElement('div');
        review.className = 'field-review';
        review.dataset.for = el.id;

        review.innerHTML = `
            <span class="field-review-status pending">
                Не перевірено
            </span>
            <button
                type="button"
                class="field-review-btn"
            >
                Підтвердити
            </button>
        `;

        // Розміщуємо блок підтвердження після поля
        el.insertAdjacentElement('afterend', review);

        const button = review.querySelector(
            '.field-review-btn'
        );

        // Користувач підтверджує, що перевірив значення
        button.addEventListener('click', () => {

            // Для обов'язкових полів не дозволяємо порожнє значення
            if (
                el.dataset.valueRequired === 'true' &&
                !el.value.trim()
            ) {
                alert(
                    `Заповніть поле «${getReviewFieldLabel(el)}».`
                );
                el.focus();
                return;
            }

            el.dataset.reviewed = 'true';

            updateFieldReviewUI(el);
            updateReviewSummary();
        });

        // Будь-яке редагування скасовує підтвердження
        const resetReview = () => {
            el.dataset.reviewed = 'false';

            updateFieldReviewUI(el);
            updateReviewSummary();
        };

        el.addEventListener('input', resetReview);
        el.addEventListener('change', resetReview);

        updateFieldReviewUI(el);
    });

    updateReviewSummary();
}


// Поля, які ще не підтверджені
function getUnreviewedFields() {
    return getActiveReviewFields().filter(el =>
        el.dataset.reviewed !== 'true'
    );
}


// Загальний стан готовності анкети
function updateReviewSummary() {
    const btn = document.getElementById('btnGenerate');

    if (!btn) return;

    let summary = document.getElementById('reviewSummary');

    if (!summary) {
        summary = document.createElement('div');
        summary.id = 'reviewSummary';

        btn.insertAdjacentElement('afterend', summary);
    }

    const pending = getUnreviewedFields();

    if (pending.length === 0) {
        summary.innerHTML = `
            <div class="review-ready">
                ✓ Усі необхідні поля перевірено.
                Можна генерувати документи.
            </div>
        `;
    } else {
        const names = pending.map(el =>
            escapeHtml(getReviewFieldLabel(el))
        );

        summary.innerHTML = `
            <div class="review-warning">
                <strong>Генерацію документів заблоковано.</strong>
                <p>
                    Необхідно перевірити ще полів:
                    <strong>${pending.length}</strong>
                </p>
                <ul>
                    ${names.map(name => `<li>${name}</li>`).join('')}
                </ul>
            </div>
        `;
    }

    // Кнопка генерації доступна лише після підтвердження всіх активних полів
    btn.disabled = pending.length > 0;
}


document.addEventListener('DOMContentLoaded', () => {
    // Одразу при відкритті сторінки ховаємо зайві поля під обраний за замовчуванням тип фірми
    toggleFields();

    initFieldReview();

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
    updateReviewSummary();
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

/*function getSafeVal(id) {
    const el = document.getElementById(id);
    if (!el) return '';
    const rawValue = el.value.trim() || el.placeholder || '';
    return escapeHtml(rawValue);
}*/

function getSafeVal(id) {
    const el = document.getElementById(id);
    return el ? escapeHtml(el.value.trim()) : '';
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

    const pendingFields = getUnreviewedFields();

    if (pendingFields.length > 0) {
        updateReviewSummary();

        alert(
            'Перед генерацією документів необхідно перевірити всі активні поля анкети.'
        );

        pendingFields[0].scrollIntoView({
            behavior: 'smooth',
            block: 'center'
        });

        pendingFields[0].focus();

        return;
    }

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
    const firmName = getSafeVal('firmName');
    const secondFirmName = getSafeVal('secondFirmName');
    const BarPhone = getSafeVal('barPhone');
    const data = {
        FIRM_NAME: firmName,
        SECOND_FIRM_NAME: secondFirmName,
        FULL_ENTITY_TITLE: resolvedType === 'HYBRID' ? `${firmName} та ${secondFirmName}` : firmName,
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
        MODULE_SECTION: window.TEMPLATES.modules[templateModuleKey],
        GDPR_CLAUSE: hasGdpr ? window.TEMPLATES.gdpr.YES : window.TEMPLATES.gdpr.NO,
        CHECKLIST_MODULE: window.TEMPLATES.checklistModules[templateModuleKey],
        GDPR_CHECKLIST_NOTE: hasGdpr ? 'та підготувати повідомлення наглядовому органу за ст. 33 GDPR (дедлайн 72 год)' : '',
        NDA_SECRET_ITEM: window.TEMPLATES.ndaClauses[resolvedType === 'TOV' ? 'TOV' : 'AO'].secretItem,
        NDA_STATUS_CLAUSE: window.TEMPLATES.ndaClauses[resolvedType === 'TOV' ? 'TOV' : 'AO'].statusClause,
        NDA_POLICE_NOTICE: window.TEMPLATES.ndaClauses[resolvedType === 'TOV' ? 'TOV' : 'AO'].policeNotice,
        NDA_TERM_CLAUSE: window.TEMPLATES.ndaClauses[resolvedType === 'TOV' ? 'TOV' : 'AO'].termClause,
        BAR_CONTACT_ITEM: (resolvedType === 'AO' || resolvedType === 'AB' || resolvedType === 'HYBRID')
            ? `<li><strong>Черговий представник Ради адвокатів регіону:</strong> ${BarPhone}</li>`
            : ''
    };
    document.getElementById('tabReg').innerHTML = applyPlaceholders(window.TEMPLATES.reglament, data);
    document.getElementById('tabApp1').innerHTML = applyPlaceholders(window.TEMPLATES.appendix1, data);
    document.getElementById('tabApp2').innerHTML = applyPlaceholders(window.TEMPLATES.appendix2, data);
    document.getElementById('tabApp3').innerHTML = applyPlaceholders(window.TEMPLATES.appendix3, data);
    document.getElementById('tabApp4').innerHTML = applyPlaceholders(window.TEMPLATES.appendix4, data);
    document.getElementById('resultSection').classList.remove('hidden');
    document.getElementById('resultSection').scrollIntoView({ behavior: 'smooth' });
}

function exportToWord_old() {
//    const content = document.getElementById('exportContainer').innerHTML;
      const exportContainer = document.getElementById('exportContainer');
      const content = Array.from(exportContainer.querySelectorAll('.tab-content'))
        .map(el => {
          const clone = el.cloneNode(true);
          clone.classList.remove('hidden');
          return clone.outerHTML;
          })
        .join('');
    const header = "<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/1999/xhtml'><head><meta charset='utf-8'><title>Регламент</title><style>body{font-family:'Times New Roman',serif;font-size:14pt;}table{width:100%;border-collapse:collapse;}th,td{border:1px solid black;padding:5px;}.tab-content{page-break-after:always;}.tab-content:last-child{page-break-after:auto;}.approval-box{text-align:right;margin-bottom:25px;font-size: 12pt;page-break-inside:avoid !important;break-inside:avoid !important;mso-pagination:widow-orphan;}.approval-box p{page-break-before:avoid !important;page-break-after:avoid !important;page-break-inside:avoid !important;}.approval-box strong{page-break-after:avoid !important;}#tabReg{page-break-before: auto !important;break-before: auto !important;}#tabReg .approval-box{page-break-before:avoid !important;break-before:avoid !important;}</style></head><body>";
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
    setTimeout(() => {
       URL.revokeObjectURL(url);
    }, 500);
}

function exportToWord() {
    const tabs = document.querySelectorAll('#exportContainer > .tab-content');
    const content = Array.from(tabs).map((tab, index) => {
        const pageBreak = index > 0
            ? '<br style="page-break-before:always; clear:both;" />'
            : '';
        return pageBreak + tab.innerHTML;
        }).join('');
    const header = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office'
          xmlns:w='urn:schemas-microsoft-com:office:word'
          xmlns='http://www.w3.org/1999/xhtml'>
    <head>
        <meta charset='utf-8'>
        <title>Регламент</title>
        <style>
            @page {
                size: 21cm 29.7cm;
                margin: 2cm 2cm 2cm 3cm;
            }

            body {
                font-family: 'Times New Roman', serif;
                font-size: 14pt;
                line-height: 1.4;
            }
            .empty2write {
                color: #d32f2f;
                font-weight: bold;
            }
            /* Заголовки */
            h3 {
                text-align: center;
                text-transform: uppercase;
            }
            .right-note {
                text-align: right;
                font-size: 12pt;
            }
            h4 {
                color: black;
            }

            /* Гриф затвердження */
            .approval-box {
                text-align: right;
                margin-bottom: 25px;
                font-size: 12pt;
                page-break-inside: avoid;
            }

            /* Таблиці документа */
            table {
                width: 100%;
                border-collapse: collapse;
            }

            th, td {
                border: 1px solid black;
                padding: 5px;
            }

            .no-borders,
            .no-borders tr,
            .no-borders td,
            .no-borders th {
                border: none !important;
}
        </style>
    </head>
    <body>`;

    const footer = "</body></html>";
    const sourceHTML = header + content + footer;

    const blob = new Blob(['\ufeff', sourceHTML], {
        type: 'application/msword'
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'Reglament_Kiberbezpeka_Yurfirma.doc';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 500);
}


// При зміні будь-якого поля анкети приховуємо попередній результат
function invalidateResult(event) {
    const field = event.target;

    // Реагуємо лише на поля введення
    if (!field.matches('input, select, textarea')) {
        return;
    }

    // Не враховуємо поля, які можуть бути всередині сформованого результату
    if (field.closest('#resultSection')) {
        return;
    }

    const resultSection = document.getElementById('resultSection');

    if (resultSection) {
        resultSection.classList.add('hidden');
    }
}

// Відстежуємо введення тексту та зміну значень полів
document.addEventListener('input', invalidateResult);
document.addEventListener('change', invalidateResult);
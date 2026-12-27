
/*
 * test-matrix.js
 * Автоматична перевірка 8 комбінацій профілю та GDPR.
 *
 * Запуск: index.html?test=matrix
 * Результати: консоль браузера + панель на сторінці.
 */

(function () {
    'use strict';

    const CASES = [
        { profile: 'AO',     category: 'ADV',   subtype: 'AO', gdpr: 'YES' },
        { profile: 'AO',     category: 'ADV',   subtype: 'AO', gdpr: 'NO'  },
        { profile: 'AB',     category: 'ADV',   subtype: 'AB', gdpr: 'YES' },
        { profile: 'AB',     category: 'ADV',   subtype: 'AB', gdpr: 'NO'  },
        { profile: 'TOV',    category: 'TOV',   subtype: null, gdpr: 'YES' },
        { profile: 'TOV',    category: 'TOV',   subtype: null, gdpr: 'NO'  },
        { profile: 'HYBRID', category: 'HYBRID',subtype: null, gdpr: 'YES' },
        { profile: 'HYBRID', category: 'HYBRID',subtype: null, gdpr: 'NO'  }
    ];

    const DOCUMENTS = [
        { id: 'tabReg',  name: 'Регламент' },
        { id: 'tabApp1', name: 'Додаток 1 — Чекліст' },
        { id: 'tabApp2', name: 'Додаток 2 — Пам’ятка' },
        { id: 'tabApp3', name: 'Додаток 3 — Інструкція ПД' },
        { id: 'tabApp4', name: 'Додаток 4 — Форми' }
    ];

    const results = [];

function confirmActiveFieldsForTest() {
    const fields = getActiveReviewFields();

    fields.forEach(el => {
        const review = el.parentElement.querySelector(
            `.field-review[data-for="${el.id}"]`
        );

        const button = review?.querySelector(
            '.field-review-btn'
        );

        if (button) {
            button.click();
        }
    });

    updateReviewSummary();
}



function clickGenerateAndGetDocuments(generateButton, resultSection) {
    let alertMessage = '';
    let scriptError = '';

    const originalAlert = window.alert;

    const captureError = event => {
        scriptError = event.message ||
            event.error?.message ||
            'Невідома JavaScript-помилка';
    };

    // Тимчасово перехоплюємо повідомлення генератора.
    window.alert = message => {
        alertMessage = String(message);
    };

    window.addEventListener('error', captureError, true);

    try {
        generateButton.click();
    } finally {
        window.alert = originalAlert;
        window.removeEventListener('error', captureError, true);
    }

    if (alertMessage) {
        throw new Error(
            `Генератор зупинився на перевірці: ${alertMessage}`
        );
    }

    if (scriptError) {
        throw new Error(
            `JavaScript-помилка під час генерації: ${scriptError}`
        );
    }

    if (!resultSection ||
        resultSection.classList.contains('hidden')) {
        throw new Error(
            'Генерація завершилася без відображення результату. ' +
            'Перевірте консоль браузера.'
        );
    }

    return getDocuments();
}



    function textFromHtml(html) {
        const element = document.createElement('div');
        element.innerHTML = html || '';
        return (element.textContent || element.innerText || '')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function normalize(text) {
        return String(text || '').replace(/\s+/g, ' ').trim().toLowerCase();
    }

    function setRadio(name, value) {
        const radio = document.querySelector(
            `input[name="${name}"][value="${value}"]`
        );

        if (!radio) {
            throw new Error(`Не знайдено radio ${name}=${value}`);
        }

        radio.checked = true;
        radio.dispatchEvent(new Event('change', { bubbles: true }));
    }

    function setField(id, value) {
        const field = document.getElementById(id);

        if (!field) {
            throw new Error(`Не знайдено поле #${id}`);
        }

        field.value = value;
        field.dispatchEvent(new Event('input', { bubbles: true }));
        field.dispatchEvent(new Event('change', { bubbles: true }));
    }

    function fillTestData(testCase, index) {
        const tag = `${testCase.profile}_${testCase.gdpr}_${index}`;

        setRadio('firmCategory', testCase.category);

        if (testCase.subtype) {
            setRadio('advSubType', testCase.subtype);
        }

        setField('firmName', `ТЕСТОВА ФІРМА ${tag}`);
        setField('secondFirmName', `ДРУГА ФІРМА ${tag}`);
        setField('city', `МІСТО ${tag}`);
        setField('hasGdpr', testCase.gdpr);

        setField('headGrk', `КЕРІВНИК ${tag}`);
        setField('headPhone', `+380501110${String(index).padStart(3, '0')}`);
        setField('techCoord', `ТЕХНІЧНИЙ КООРДИНАТОР ${tag}`);
        setField('techPhone', `+380671110${String(index).padStart(3, '0')}`);
        setField('legalCoord', `ЮРИСТ ${tag}`);

        setField('backupChannel', `РЕЗЕРВНИЙ КАНАЛ ${tag}`);
        setField('cloudSystems', `ХМАРНІ СИСТЕМИ ${tag}`);
        setField('barPhone', `ТЕЛЕФОН АДВОКАТУРИ ${tag}`);
        setField('forensicsContact', `ФАХІВЕЦЬ ${tag}`);
        setField('ndaPenalty', '12345');
        setField('ndaYears', '5');
    }

    function getDocuments() {
        const documents = {};

        for (const item of DOCUMENTS) {
            const element = document.getElementById(item.id);

            if (!element) {
                throw new Error(`Не знайдено контейнер #${item.id}`);
            }

            documents[item.id] = {
                name: item.name,
                html: element.innerHTML,
                text: element.textContent || ''
            };
        }

        return documents;
    }

    function addCheck(caseResult, description, passed, details) {
        caseResult.checks.push({
            description,
            passed: Boolean(passed),
            details: details || ''
        });
    }

    // Перевіряє, чи присутній у згенерованому документі
    // характерний текст відповідного шаблонного модуля.
    function checkTemplateSignature(caseResult, documentId, template) {
        if (!template) {
            addCheck(
                caseResult,
                `Шаблон для ${documentId} доступний`,
                false,
                'Не знайдено відповідний модуль у window.TEMPLATES'
            );
            return;
        }

        const expected = textFromHtml(template)
            .replace(/\{\{[A-Z0-9_]+\}\}/g, '')
            .replace(/\s+/g, ' ')
            .trim();

        const actual = normalize(caseResult.documents[documentId].text);
        const signature = normalize(expected).slice(0, 45);

        // Якщо шаблон дуже короткий, перевірка все одно можлива.
        const passed = signature.length >= 12 && actual.includes(signature);

        addCheck(
            caseResult,
            `Правильний модуль у ${documentId}`,
            passed,
            passed ? '' : `Не знайдено фрагмент: "${signature}"`
        );
    }

    function runChecks(testCase, index, documents) {
        const result = {
            profile: testCase.profile,
            gdpr: testCase.gdpr,
            documents,
            checks: []
        };

        // 1. Усі чотири документи мають бути сформовані.
        for (const item of DOCUMENTS) {
            const doc = documents[item.id];

            addCheck(
                result,
                `${item.name}: документ не порожній`,
                Boolean(doc.text.trim()),
                doc.text.trim() ? '' : 'Контейнер документа порожній'
            );

            addCheck(
                result,
                `${item.name}: немає незамінених маркерів`,
                !/\{\{[A-Z0-9_]+\}\}/.test(doc.html),
                'Залишилися маркери виду {{PLACEHOLDER}}'
            );

            addCheck(
                result,
                `${item.name}: немає технічних значень undefined/NaN`,
                !/\b(undefined|NaN)\b/.test(doc.text),
                'Знайдено undefined або NaN'
            );
        }

        const reg = documents.tabReg.text;
        const regLower = normalize(reg);

        // 2. Перевірка формулювання затвердження.
        if (testCase.profile === 'AO') {
            addCheck(
                result,
                'AO: рішення загальних зборів партнерів',
                regLower.includes('рішенням загальних зборів партнерів')
            );
        } else {
            addCheck(
                result,
                `${testCase.profile}: наказ керівника`,
                regLower.includes('наказом керівника')
            );
        }

if (testCase.profile === 'AO') {
    addCheck(
        result,
        'AO: немає затвердження наказом керівника',
        !regLower.includes('наказом керівника')
    );
}

        if (testCase.profile !== 'AO') {
            addCheck(
                result,
                `${testCase.profile}: немає формулювання про загальні збори`,
                !regLower.includes('рішенням загальних зборів партнерів')
            );
        }

        // 3. Перевірка маркерів тестових даних.
        const tag = `${testCase.profile}_${testCase.gdpr}_${index}`;
        const firmMarker = `ТЕСТОВА ФІРМА ${tag}`;
        const secondFirmMarker = `ДРУГА ФІРМА ${tag}`;
        const barPhoneMarker = `ТЕЛЕФОН АДВОКАТУРИ ${tag}`;

        addCheck(
            result,
            'Найменування основної фірми підставлено',
            Object.values(documents).some(doc => doc.text.includes(firmMarker))
        );

        const allText = Object.values(documents)
            .map(doc => doc.text)
            .join(' ');

        if (testCase.profile === 'HYBRID') {
            addCheck(
                result,
                'HYBRID: дані другої юридичної особи підставлено',
                allText.includes(secondFirmMarker)
            );
        } else {
            addCheck(
                result,
                `${testCase.profile}: немає даних другої юридичної особи`,
                !allText.includes(secondFirmMarker)
            );
        }

        if (testCase.profile === 'TOV') {
            addCheck(
                result,
                'TOV: немає контакту адвокатського самоврядування',
                !allText.includes(barPhoneMarker)
            );
        } else {
            addCheck(
                result,
                `${testCase.profile}: контакт адвокатського самоврядування підставлено`,
                allText.includes(barPhoneMarker)
            );
        }

        // 4. Перевірка відповідності модулів шаблонам.
        const moduleKey = testCase.profile === 'AB' ? 'AO' : testCase.profile;

        if (window.TEMPLATES) {
            checkTemplateSignature(
                result,
                'tabReg',
                window.TEMPLATES.modules &&
                window.TEMPLATES.modules[moduleKey]
            );

            checkTemplateSignature(
                result,
                'tabApp1',
                window.TEMPLATES.checklistModules &&
                window.TEMPLATES.checklistModules[moduleKey]
            );

            // Перевірка GDPR-фрагмента в ------Регламенті----- в Інструкції!
            checkTemplateSignature(
                result,
                'tabApp3',
                window.TEMPLATES.gdpr &&
                window.TEMPLATES.gdpr[testCase.gdpr]
            );
        } else {
            addCheck(
                result,
                'Об’єкт window.TEMPLATES доступний',
                false,
                'Не знайдено шаблони'
            );
        }

        // 5. Перевірка, що старі тестові дані не просочилися
        // з попереднього сценарію.
        if (index > 0) {
            const previous = CASES[index - 1];
            const previousTag = `${previous.profile}_${previous.gdpr}_${index - 1}`;
            const previousFirm = `ТЕСТОВА ФІРМА ${previousTag}`;

            addCheck(
                result,
                'Немає найменування з попереднього сценарію',
                !allText.includes(previousFirm)
            );
        }

        return result;
    }

    function saveFormState() {
        const state = [];

        document.querySelectorAll(
            'input, select, textarea'
        ).forEach((element, index) => {
            state.push({
    index,
    element,
    value: element.value,
    checked: element.checked,
    reviewed: element.dataset.reviewed
            });
        });

        return state;
    }

    function restoreFormState(state) {
           // Відновлюємо значення полів і вибір перемикачів.
        state.forEach(item => {
            if (item.element.type === 'radio' ||
                item.element.type === 'checkbox') {
                item.element.checked = item.checked;
            } else {
                item.element.value = item.value;
            }
        });

        // Оновлюємо видимість полів відповідно до відновленого профілю.
        const selectedCategory = document.querySelector(
            'input[name="firmCategory"]:checked'
        );

        if (selectedCategory) {
            selectedCategory.dispatchEvent(
                new Event('change', { bubbles: true })
            );
        }

        //  Відновлюємо попередній стан підтвердження кожного поля.
        state.forEach(item => {
          if (item.reviewed !== undefined) {
            item.element.dataset.reviewed = item.reviewed;
             updateFieldReviewUI(item.element);
          }
        });

        //   Оновлюємо інформацію про підтвердження полів.
        updateReviewSummary();

        // Тестовий результат не залишаємо на сторінці як актуальний.
        const resultSection = document.getElementById('resultSection');

        if (resultSection) {
            resultSection.classList.add('hidden');
        }
    }

    function renderReport() {
        // Видаляємо попередній звіт перед формуванням нового.
        document.getElementById('matrixTestReport')?.remove();

        const total = results.reduce(
            (sum, result) => sum + result.checks.length,
            0
        );

        const passed = results.reduce(
            (sum, result) =>
                sum + result.checks.filter(check => check.passed).length,
            0
        );

        const failed = total - passed;

        console.group('Результати тестування конфігуратора');
        console.table(results.map(result => ({
            profile: result.profile,
            GDPR: result.gdpr,
            passed: result.checks.filter(c => c.passed).length,
            failed: result.checks.filter(c => !c.passed).length
        })));

        results.forEach(result => {
            const failures = result.checks.filter(check => !check.passed);

            if (failures.length) {
                console.group(`ПОМИЛКИ: ${result.profile} / ${result.gdpr}`);
                console.table(failures);
                console.groupEnd();
            }
        });

        console.groupEnd();

        const panel = document.createElement('section');
        panel.id = 'matrixTestReport';

        Object.assign(panel.style, {
            position: 'fixed',
            zIndex: '99999',
            top: '15px',
            right: '15px',
            width: 'min(680px, calc(100vw - 30px))',
            maxHeight: '85vh',
            overflow: 'auto',
            padding: '18px',
            background: '#fff',
            color: '#222',
            border: '2px solid #555',
            borderRadius: '8px',
            boxShadow: '0 4px 24px rgba(0,0,0,.25)',
            font: '13px/1.45 Arial, sans-serif'
        });

        const heading = document.createElement('h2');
        heading.textContent = 'Звіт тестування конфігуратора';
        panel.appendChild(heading);

        const summary = document.createElement('p');
        summary.textContent =
            `Перевірок: ${total}. Успішно: ${passed}. Помилок: ${failed}.`;
        summary.style.fontWeight = 'bold';
        panel.appendChild(summary);

        results.forEach(result => {
            const section = document.createElement('div');
            section.style.marginTop = '12px';
            section.style.borderTop = '1px solid #ccc';
            section.style.paddingTop = '8px';

            const title = document.createElement('strong');
            title.textContent = `${result.profile} / GDPR ${result.gdpr}`;
            section.appendChild(title);

            result.checks.forEach(check => {
                const line = document.createElement('div');
                line.textContent =
                    `${check.passed ? '✓' : '✗'} ${check.description}` +
                    (check.details ? ` — ${check.details}` : '');
                line.style.color = check.passed ? '#176b35' : '#b00020';
                section.appendChild(line);
            });

            panel.appendChild(section);
        });

        const close = document.createElement('button');
        close.type = 'button';
        close.textContent = 'Закрити звіт';
        close.style.marginTop = '16px';
        close.style.padding = '8px 14px';
        close.addEventListener('click', () => panel.remove());
        panel.appendChild(close);

        document.body.appendChild(panel);

        console.log(`ПІДСУМОК: ${passed}/${total} перевірок успішні.`);
    }


    // Виконання одного сценарію за профілем та GDPR.
    function runMatrixScenario(profile, gdpr) {

        const index = CASES.findIndex(item =>
            item.profile === profile &&
            item.gdpr === gdpr
        );

        if (index === -1) {
            console.error(`Невідомий сценарій: ${profile} / GDPR ${gdpr}`);
            return;
        }

        const testCase = CASES[index];

        // Прибираємо попередній звіт.
        results.length = 0;

        // Знаходимо область результатів.
        const resultSection = document.getElementById('resultSection');

        try {

            console.log(`Ручний тест: ${profile} / GDPR ${gdpr}`);

            // 1. Заповнюємо анкету тестовими даними.
            fillTestData(testCase, index);

            // 2. Підтверджуємо всі активні поля.
            confirmActiveFieldsForTest();

            // 3. Перевіряємо підтвердження активних полів.
            const unreviewed = getUnreviewedFields();

            if (unreviewed.length > 0) {
                throw new Error(
                    `Не підтверджено ${unreviewed.length} активних полів`
                );
            }

            // 4. Знаходимо штатну кнопку генерації.
            const generateButton = document.getElementById('btnGenerate');

            if (!generateButton) {
                throw new Error('Не знайдено кнопку #btnGenerate');
            }

            // 5. Приховуємо результат попереднього сценарію.
            if (resultSection) {
                resultSection.classList.add('hidden');
            }

            // 6. Перевіряємо готовність генератора.
            updateReviewSummary();

            if (generateButton.disabled) {
                throw new Error('Кнопка генерації заблокована');
            }

            // 7. Імітуємо натискання штатної кнопки генерації.
            const documents = clickGenerateAndGetDocuments(
                generateButton,
                resultSection
            );

            // 8. Перевіряємо сформовані документи.
            results.push(
                runChecks(testCase, index, documents)
            );

        } catch (error) {

            console.error(
                `Помилка сценарію ${profile} / GDPR ${gdpr}:`,
                error
            );

            results.push({
                profile: profile,
                gdpr: gdpr,
                documents: {},
                checks: [{
                    description: 'Виконання сценарію',
                    passed: false,
                    details: error.message
                }]
            });
        }

        // 9. Показуємо звіт, але НЕ відновлюємо анкету
        // і НЕ приховуємо сформовані документи.
        renderReport();
    }

    // Робимо функцію доступною кнопкам тестової панелі.
    window.runMatrixScenario = runMatrixScenario;

    function runMatrix() {
        const originalState = saveFormState();

        // Кожен повний запуск матриці починається з чистого звіту.
        results.length = 0;

        try {
            CASES.forEach((testCase, index) => {
                console.log(
                    `Тест ${index + 1}/8: ${testCase.profile}, GDPR ${testCase.gdpr}`
                );

                fillTestData(testCase, index);

                // Підтверджуємо всі активні поля після заповнення тестовими даними.
                confirmActiveFieldsForTest();

                // Контроль: генерацію не можна продовжувати,
                // якщо хоча б одне активне поле залишилося непідтвердженим.
                const unreviewed = getUnreviewedFields();

                if (unreviewed.length > 0) {
                  throw new Error(
                   `Не підтверджено ${unreviewed.length} полів у сценарії ${testCase.profile} / GDPR ${testCase.gdpr}`
                  );
                }

                const generateButton = document.getElementById('btnGenerate');

                if (!generateButton) {
                  throw new Error('Не знайдено кнопку #btnGenerate');
                }

                if (generateButton.disabled) {
                  throw new Error('Кнопка генерації заблокована');
                }

                const resultSection = document.getElementById('resultSection');

                const documents = clickGenerateAndGetDocuments(
                  generateButton,
                  resultSection
                );

                results.push(
                  runChecks(testCase, index, documents)
                );

            });
        } catch (error) {
            console.error('Помилка виконання тестового сценарію:', error);

            results.push({
                profile: 'SYSTEM',
                gdpr: '—',
                documents: {},
                checks: [{
                    description: 'Виконання тестового сценарію',
                    passed: false,
                    details: error.message
                }]
            });
        } finally {
            restoreFormState(originalState);
            renderReport();
        }
    }
/*
    function start() {
        // Даємо основному конфігуратору завершити ініціалізацію.
        setTimeout(runMatrix, 150);
    }

    if (document.readyState === 'complete') {
        start();
    } else {
        window.addEventListener('load', start, { once: true });
    }
})();
*/
    // Відкриваємо функцію матричного тестування для виклику з кнопки.
    window.runMatrixTests = runMatrix;

    // Автоматичний запуск — тільки за параметром ?test=matrix.
    // Функція повного матричного тестування доступна зовні.
    const params = new URLSearchParams(window.location.search);

    if (params.get('test') === 'matrix') {
        function start() {
            setTimeout(runMatrix, 150);
        }

        if (document.readyState === 'complete') {
            start();
        } else {
            window.addEventListener('load', start, { once: true });
        }
    }

})();

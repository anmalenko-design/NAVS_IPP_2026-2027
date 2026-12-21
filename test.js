window.addEventListener('load', () => {
    // Невелика затримка (100 мс), щоб основний script.js гарантовано встиг підготувати форму
    setTimeout(() => {
        // 1. Обираємо радіокнопку «Юридична компанія (ТОВ / ПП)»
        const tovRadio = document.querySelector('input[name="firmCategory"][value="TOV"]');
        if (tovRadio) {
            tovRadio.checked = true;
            // Імітуємо ручний клік/зміну, щоб спрацювало приховування зайвих полів
            tovRadio.dispatchEvent(new Event('change'));
        }

        // 2. Встановлюємо у списку GDPR значення «YES»
        const gdprSelect = document.getElementById('hasGdpr');
        if (gdprSelect) {
            gdprSelect.value = 'YES';
            gdprSelect.dispatchEvent(new Event('change'));
        }

        // 3. Натискаємо кнопку «Згенерувати...»
        const btnGenerate = document.getElementById('btnGenerate');
        if (btnGenerate) {
            btnGenerate.click();
        }
    }, 100);
});
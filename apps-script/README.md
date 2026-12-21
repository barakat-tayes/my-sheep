# مرعى: إعداد أوراق Google Sheets

يُنشئ `Code.gs` هذه الأوراق عند تشغيل `setupSheets()` من مشروع Apps Script المرتبط بملف Sheets:

| الورقة | الغرض |
| --- | --- |
| Sheep | رقم الخروف وحالته والشراء والسلالة والحظيرة |
| Weights | أوزان الخرفان بتاريخ القياس |
| Treatments | العلاج أو اللقاح وموعد المتابعة |
| Finance | المصاريف والإيرادات وتصنيفها |
| Sales | البيع الفردي أو الجماعي وقيمته |
| Settings | إعدادات المزرعة |

## الإعداد

1. افتح ملف Sheets في حساب Google الذي سيملك التطبيق.
2. اختر **الإضافات > Apps Script**.
3. استبدل محتوى `Code.gs` بمحتوى الملف الموجود هنا.
4. شغّل `setupSheets()` مرة واحدة ووافق على صلاحيات Google.
5. افحص أن الأوراق الست ظهرت بعناوين الأعمدة.

واجهة Apps Script تقرأ وتحفظ بيانات التطبيق عبر `google.script.run`. تحفظ نسخة حالة التطبيق في `Settings` وتكتب السجلات المرتبة في أوراقها المختصة.

## النشر التلقائي من GitHub

يوجد workflow في `.github/workflows/deploy-apps-script.yml`. بعد إعداد أسرار المستودع، كل دفع إلى `main` يرفع ملفات Apps Script ويحدّث نشر الويب نفسه.

أضف الأسرار الثلاثة في GitHub: **Settings > Secrets and variables > Actions > New repository secret**:

- `CLASP_SCRIPT_ID`: معرّف المشروع من عنوان محرر Apps Script، بين `/projects/` و`/edit`.
- `CLASP_DEPLOYMENT_ID`: الجزء بين `/s/` و`/exec` في رابط نشر التطبيق.
- `CLASPRC_JSON`: بيانات clasp التي ينشئها `clasp login` لحساب Google مالك المشروع. لا تضعها في الملفات أو المحادثة؛ خزّنها فقط كـ GitHub Actions secret.

بعد حفظ الأسرار، اختبر من **Actions > Deploy Apps Script > Run workflow**. إذا نجح التشغيل، فكل تحديث لاحق لملفات `apps-script/` على فرع `main` ينشر نسخة جديدة على رابط `/exec` نفسه. Google لا يسحب الملفات من GitHub تلقائيًا؛ هذا الـ workflow هو الذي يزامنها.

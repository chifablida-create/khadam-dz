// Official Google Play Console 783-Row CSV Generators (Matched 100% to Google Play Console Arabic Template)

interface BaseCsvRow {
  qId: string;
  rId: string;
  req: string;
  label: string;
}

const HEADER_ROW =
  'Question ID (machine readable),Response ID (machine readable),Response value,Answer requirement,Human-friendly question label';

// Rows 2..23 (General Data Safety Questions)
const GENERAL_ROWS: BaseCsvRow[] = [
  {
    qId: 'PSL_DATA_COLLECTION_COLLECTS_PERSONAL_DATA',
    rId: '',
    req: 'REQUIRED',
    label: 'هل يجمع تطبيقك أو يشارك أي نوع من أنواع بيانات المستخدمين المطلوبة؟'
  },
  {
    qId: 'PSL_DATA_COLLECTION_ENCRYPTED_IN_TRANSIT',
    rId: '',
    req: 'MAYBE_REQUIRED',
    label: 'هل يتم تشفير جميع بيانات المستخدمين التي يجمعها تطبيقك أثناء نقلها؟'
  },
  {
    qId: 'PSL_SUPPORTED_ACCOUNT_CREATION_METHODS',
    rId: 'PSL_ACM_USER_ID_PASSWORD',
    req: 'MULTIPLE_CHOICE',
    label: 'ما هي طريقة إنشاء الحساب التي يوفِّرها تطبيقك؟ يُرجى اختيار جميع الطرق المتوفِّرة. / اسم المستخدم وكلمة المرور'
  },
  {
    qId: 'PSL_SUPPORTED_ACCOUNT_CREATION_METHODS',
    rId: 'PSL_ACM_USER_ID_OTHER_AUTH',
    req: 'MULTIPLE_CHOICE',
    label: 'ما هي طريقة إنشاء الحساب التي يوفِّرها تطبيقك؟ يُرجى اختيار جميع الطرق المتوفِّرة. / اسم المستخدم وآليات مصادقة أخرى'
  },
  {
    qId: 'PSL_SUPPORTED_ACCOUNT_CREATION_METHODS',
    rId: 'PSL_ACM_USER_ID_PASSWORD_OTHER_AUTH',
    req: 'MULTIPLE_CHOICE',
    label: 'ما هي طريقة إنشاء الحساب التي يوفِّرها تطبيقك؟ يُرجى اختيار جميع الطرق المتوفِّرة. / اسم المستخدم وكلمة المرور وطُرق أخرى للمصادقة'
  },
  {
    qId: 'PSL_SUPPORTED_ACCOUNT_CREATION_METHODS',
    rId: 'PSL_ACM_OAUTH',
    req: 'MULTIPLE_CHOICE',
    label: 'ما هي طريقة إنشاء الحساب التي يوفِّرها تطبيقك؟ يُرجى اختيار جميع الطرق المتوفِّرة. / OAuth'
  },
  {
    qId: 'PSL_SUPPORTED_ACCOUNT_CREATION_METHODS',
    rId: 'PSL_ACM_OTHER',
    req: 'MULTIPLE_CHOICE',
    label: 'ما هي طريقة إنشاء الحساب التي يوفِّرها تطبيقك؟ يُرجى اختيار جميع الطرق المتوفِّرة. / أخرى'
  },
  {
    qId: 'PSL_SUPPORTED_ACCOUNT_CREATION_METHODS',
    rId: 'PSL_ACM_NONE',
    req: 'MULTIPLE_CHOICE',
    label: 'ما هي طريقة إنشاء الحساب التي يوفِّرها تطبيقك؟ يُرجى اختيار جميع الطرق المتوفِّرة. / لا يسمح التطبيق للمستخدم بإنشاء حساب'
  },
  {
    qId: 'PSL_ACM_SPECIFY',
    rId: '',
    req: 'MAYBE_REQUIRED',
    label: 'قدِّم وصفًا لطريقة إنشاء الحساب التي يوفِّرها تطبيقك'
  },
  {
    qId: 'PSL_ACCOUNT_DELETION_URL',
    rId: '',
    req: 'MAYBE_REQUIRED',
    label: 'أضِف رابطًا يتيح للمستخدم طلب حذف حسابه والبيانات المرتبطة به '
  },
  {
    qId: 'PSL_SUPPORT_DATA_DELETION_BY_USER',
    rId: 'DATA_DELETION_YES',
    req: 'SINGLE_CHOICE',
    label: 'هل يتم توفير طريقة للمستخدمين لطلب حذف بياناتهم؟ / نعم'
  },
  {
    qId: 'PSL_SUPPORT_DATA_DELETION_BY_USER',
    rId: 'DATA_DELETION_NO',
    req: 'SINGLE_CHOICE',
    label: 'هل يتم توفير طريقة للمستخدمين لطلب حذف بياناتهم؟ / لا'
  },
  {
    qId: 'PSL_SUPPORT_DATA_DELETION_BY_USER',
    rId: 'DATA_DELETION_NO_AUTO_DELETED',
    req: 'SINGLE_CHOICE',
    label: 'هل يتم توفير طريقة للمستخدمين لطلب حذف بياناتهم؟ / لا، ولكن يتم حذف بيانات المستخدمين تلقائيًا خلال 90 يومًا'
  },
  {
    qId: 'PSL_DATA_DELETION_URL',
    rId: '',
    req: 'MAYBE_REQUIRED',
    label: 'عنوان URL لطلب حذف البيانات'
  },
  {
    qId: 'PSL_DATA_COLLECTION_COMPLIES_FAMILY_POLICY',
    rId: '',
    req: 'OPTIONAL',
    label:
      '"لا تُجب عن هذا السؤال إلا إذا أشرت إلى أنّ الفئة العمرية التي يستهدفها تطبيقك تشمل الأطفال، أو كنت مشتركًا في برنامج ""التطبيقات المناسبة للعائلة"". وإذا كان أي مما سبق صحيحًا، عليك اتّباع سياسة العائلات في Google Play (https://support.google.com/googleplay/android-developer/answer/9893335). هل تريد السماح للمستخدمين بالتعرّف على هذا الالتزام في قسم ""أمان البيانات"" ضمن بطاقة بيانات المتجر؟"'
  },
  {
    qId: 'PSL_INDEPENDENTLY_VALIDATED',
    rId: '',
    req: 'OPTIONAL',
    label:
      '"وفقًا لإطار عمل تقييم أمان تطبيقات الأجهزة الجوّالة (MASA)، هل خضع تطبيقك لمراجعة أمان مستقلة؟ عليك عدم الإجابة بـ ""نعم"" إلا إذا كانت نتائج المراجعة جيدة."'
  },
  {
    qId: 'PSL_UPI_BADGE_OPT_IN',
    rId: '',
    req: 'OPTIONAL',
    label: 'هل تريد عرض هذه الشارة على بطاقة بيانات المتجر؟'
  },
  {
    qId: 'PSL_HAS_OUTSIDE_APP_ACCOUNTS',
    rId: '',
    req: 'OPTIONAL',
    label: 'هل يمكن للمستخدمين تسجيل الدخول إلى تطبيقك باستخدام حسابات تم إنشاؤها خارج التطبيق؟'
  },
  {
    qId: 'PSL_OUTSIDE_APP_ACCOUNT_TYPES',
    rId: 'PSL_LOGIN_WITH_OUTSIDE_APP_ID',
    req: 'MULTIPLE_CHOICE',
    label: 'كيف يتم إنشاء هذه الحسابات؟ / إحدى طرق إثبات الهوية خارج التطبيق (مثل ربط شريحة SIM أو الاشتراك في خدمة)'
  },
  {
    qId: 'PSL_OUTSIDE_APP_ACCOUNT_TYPES',
    rId: 'PSL_LOGIN_THROUGH_EMPLOYMENT_OR_ENTERPRISE_ACCOUNT',
    req: 'MULTIPLE_CHOICE',
    label: 'كيف يتم إنشاء هذه الحسابات؟ / من خلال حسابات العمل أو حسابات الموظفين'
  },
  {
    qId: 'PSL_OUTSIDE_APP_ACCOUNT_TYPES',
    rId: 'PSL_OUTSIDE_APP_ACCOUNT_TYPE_OTHER',
    req: 'MULTIPLE_CHOICE',
    label: 'كيف يتم إنشاء هذه الحسابات؟ / أخرى'
  },
  {
    qId: 'PSL_OUTSIDE_APP_ACCOUNT_TYPE_SPECIFY',
    rId: '',
    req: 'MAYBE_REQUIRED',
    label: 'يُرجى وصف كيفية إنشاء هذه الحسابات'
  }
];

// Rows 24..61 (All 38 Data Types in exact Play Console order)
const DATA_TYPES: Array<{ categoryId: string; typeId: string; catLabel: string; shortLabel: string }> = [
  { categoryId: 'PSL_DATA_TYPES_PERSONAL', typeId: 'PSL_NAME', catLabel: 'المعلومات الشخصية', shortLabel: 'الاسم' },
  { categoryId: 'PSL_DATA_TYPES_PERSONAL', typeId: 'PSL_EMAIL', catLabel: 'المعلومات الشخصية', shortLabel: 'عنوان بريد إلكتروني' },
  { categoryId: 'PSL_DATA_TYPES_PERSONAL', typeId: 'PSL_USER_ACCOUNT', catLabel: 'المعلومات الشخصية', shortLabel: 'أرقام تعريف المستخدمين' },
  { categoryId: 'PSL_DATA_TYPES_PERSONAL', typeId: 'PSL_ADDRESS', catLabel: 'المعلومات الشخصية', shortLabel: 'العنوان' },
  { categoryId: 'PSL_DATA_TYPES_PERSONAL', typeId: 'PSL_PHONE', catLabel: 'المعلومات الشخصية', shortLabel: 'رقم الهاتف' },
  { categoryId: 'PSL_DATA_TYPES_PERSONAL', typeId: 'PSL_RACE_ETHNICITY', catLabel: 'المعلومات الشخصية', shortLabel: 'العِرق والأصل العِرقي' },
  { categoryId: 'PSL_DATA_TYPES_PERSONAL', typeId: 'PSL_POLITICAL_RELIGIOUS', catLabel: 'المعلومات الشخصية', shortLabel: 'المعتقدات الدينية أو السياسية' },
  { categoryId: 'PSL_DATA_TYPES_PERSONAL', typeId: 'PSL_SEXUAL_ORIENTATION_GENDER_IDENTITY', catLabel: 'المعلومات الشخصية', shortLabel: 'الميل الجنسي' },
  { categoryId: 'PSL_DATA_TYPES_PERSONAL', typeId: 'PSL_OTHER_PERSONAL', catLabel: 'المعلومات الشخصية', shortLabel: 'معلومات أخرى' },
  { categoryId: 'PSL_DATA_TYPES_FINANCIAL', typeId: 'PSL_CREDIT_DEBIT_BANK_ACCOUNT_NUMBER', catLabel: 'المعلومات المالية', shortLabel: 'معلومات الدفع الخاصة بالمستخدم' },
  { categoryId: 'PSL_DATA_TYPES_FINANCIAL', typeId: 'PSL_PURCHASE_HISTORY', catLabel: 'المعلومات المالية', shortLabel: 'سجلّ الشراء' },
  { categoryId: 'PSL_DATA_TYPES_FINANCIAL', typeId: 'PSL_CREDIT_SCORE', catLabel: 'المعلومات المالية', shortLabel: 'الجدارة الائتمانية' },
  { categoryId: 'PSL_DATA_TYPES_FINANCIAL', typeId: 'PSL_OTHER', catLabel: 'المعلومات المالية', shortLabel: 'معلومات مالية أخرى' },
  { categoryId: 'PSL_DATA_TYPES_LOCATION', typeId: 'PSL_APPROX_LOCATION', catLabel: 'الموقع الجغرافي', shortLabel: 'الموقع الجغرافي التقريبي' },
  { categoryId: 'PSL_DATA_TYPES_LOCATION', typeId: 'PSL_PRECISE_LOCATION', catLabel: 'الموقع الجغرافي', shortLabel: 'الموقع الجغرافي الدقيق' },
  { categoryId: 'PSL_DATA_TYPES_SEARCH_AND_BROWSING', typeId: 'PSL_WEB_BROWSING_HISTORY', catLabel: 'تصفُّح الويب', shortLabel: 'سجلّ تصفُّح الويب' },
  { categoryId: 'PSL_DATA_TYPES_EMAIL_AND_TEXT', typeId: 'PSL_EMAILS', catLabel: 'الرسائل', shortLabel: 'الرسائل الإلكترونية' },
  { categoryId: 'PSL_DATA_TYPES_EMAIL_AND_TEXT', typeId: 'PSL_SMS_CALL_LOG', catLabel: 'الرسائل', shortLabel: 'الرسائل القصيرة (SMS) أو رسائل الوسائط المتعددة (MMS)' },
  { categoryId: 'PSL_DATA_TYPES_EMAIL_AND_TEXT', typeId: 'PSL_OTHER_MESSAGES', catLabel: 'الرسائل', shortLabel: 'الرسائل الأخرى داخل التطبيق' },
  { categoryId: 'PSL_DATA_TYPES_PHOTOS_AND_VIDEOS', typeId: 'PSL_PHOTOS', catLabel: 'الصور والفيديوهات', shortLabel: 'الصور' },
  { categoryId: 'PSL_DATA_TYPES_PHOTOS_AND_VIDEOS', typeId: 'PSL_VIDEOS', catLabel: 'الصور والفيديوهات', shortLabel: 'الفيديوهات' },
  { categoryId: 'PSL_DATA_TYPES_AUDIO', typeId: 'PSL_AUDIO', catLabel: 'الملفات الصوتية', shortLabel: 'التسجيلات الصوتية' },
  { categoryId: 'PSL_DATA_TYPES_AUDIO', typeId: 'PSL_MUSIC', catLabel: 'الملفات الصوتية', shortLabel: 'ملفات الموسيقى' },
  { categoryId: 'PSL_DATA_TYPES_AUDIO', typeId: 'PSL_OTHER_AUDIO', catLabel: 'الملفات الصوتية', shortLabel: 'الملفات الصوتية الأخرى' },
  { categoryId: 'PSL_DATA_TYPES_HEALTH_AND_FITNESS', typeId: 'PSL_HEALTH', catLabel: 'الصحة واللياقة البدنية', shortLabel: 'معلومات عن الصحة' },
  { categoryId: 'PSL_DATA_TYPES_HEALTH_AND_FITNESS', typeId: 'PSL_FITNESS', catLabel: 'الصحة واللياقة البدنية', shortLabel: 'معلومات عن اللياقة البدنية' },
  { categoryId: 'PSL_DATA_TYPES_CONTACTS', typeId: 'PSL_CONTACTS', catLabel: 'جهات الاتصال', shortLabel: 'جهات الاتصال' },
  { categoryId: 'PSL_DATA_TYPES_CALENDAR', typeId: 'PSL_CALENDAR', catLabel: 'تقويم Google', shortLabel: 'أحداث التقويم' },
  { categoryId: 'PSL_DATA_TYPES_APP_PERFORMANCE', typeId: 'PSL_CRASH_LOGS', catLabel: 'معلومات التطبيق وأداؤه', shortLabel: 'سجلّات الأعطال' },
  { categoryId: 'PSL_DATA_TYPES_APP_PERFORMANCE', typeId: 'PSL_PERFORMANCE_DIAGNOSTICS', catLabel: 'معلومات التطبيق وأداؤه', shortLabel: 'بيانات التشخيص' },
  { categoryId: 'PSL_DATA_TYPES_APP_PERFORMANCE', typeId: 'PSL_OTHER_PERFORMANCE', catLabel: 'معلومات التطبيق وأداؤه', shortLabel: 'أي بيانات أخرى عن أداء التطبيق' },
  { categoryId: 'PSL_DATA_TYPES_FILES_AND_DOCS', typeId: 'PSL_FILES_AND_DOCS', catLabel: 'الملفات والمستندات', shortLabel: 'الملفات والمستندات' },
  { categoryId: 'PSL_DATA_TYPES_APP_ACTIVITY', typeId: 'PSL_USER_INTERACTION', catLabel: 'النشاط على التطبيق', shortLabel: 'تفاعلات المستخدمين مع التطبيق' },
  { categoryId: 'PSL_DATA_TYPES_APP_ACTIVITY', typeId: 'PSL_IN_APP_SEARCH_HISTORY', catLabel: 'النشاط على التطبيق', shortLabel: 'سجلّ البحث داخل التطبيق' },
  { categoryId: 'PSL_DATA_TYPES_APP_ACTIVITY', typeId: 'PSL_APPS_ON_DEVICE', catLabel: 'النشاط على التطبيق', shortLabel: 'التطبيقات المثبّتة' },
  { categoryId: 'PSL_DATA_TYPES_APP_ACTIVITY', typeId: 'PSL_USER_GENERATED_CONTENT', catLabel: 'النشاط على التطبيق', shortLabel: 'أي محتوى آخر من إنشاء المستخدمين' },
  { categoryId: 'PSL_DATA_TYPES_APP_ACTIVITY', typeId: 'PSL_OTHER_APP_ACTIVITY', catLabel: 'النشاط على التطبيق', shortLabel: 'الإجراءات الأخرى' },
  { categoryId: 'PSL_DATA_TYPES_IDENTIFIERS', typeId: 'PSL_DEVICE_ID', catLabel: 'الجهاز أو أرقام التعريف الأخرى', shortLabel: 'الجهاز أو أرقام التعريف الأخرى' }
];

// The 19 PSL_DATA_USAGE_RESPONSES sub-rows per data type (38 * 19 = 722 rows)
const USAGE_SUBROWS: Array<{ suffix: string; rId: string; req: string; labelSuffix: string }> = [
  {
    suffix: 'PSL_DATA_USAGE_COLLECTION_AND_SHARING',
    rId: 'PSL_DATA_USAGE_ONLY_COLLECTED',
    req: 'MULTIPLE_CHOICE',
    labelSuffix: 'هل يتم جمع هذه البيانات أو مشاركتها أو كلاهما؟ / بيانات يتم جمعها'
  },
  {
    suffix: 'PSL_DATA_USAGE_COLLECTION_AND_SHARING',
    rId: 'PSL_DATA_USAGE_ONLY_SHARED',
    req: 'MULTIPLE_CHOICE',
    labelSuffix: 'هل يتم جمع هذه البيانات أو مشاركتها أو كلاهما؟ / بيانات تتم مشاركتها'
  },
  {
    suffix: 'PSL_DATA_USAGE_EPHEMERAL',
    rId: '',
    req: 'MAYBE_REQUIRED',
    labelSuffix: 'هل تتم معالجة هذه البيانات بشكل مؤقت؟'
  },
  {
    suffix: 'DATA_USAGE_USER_CONTROL',
    rId: 'PSL_DATA_USAGE_USER_CONTROL_OPTIONAL',
    req: 'SINGLE_CHOICE',
    labelSuffix: 'هل هذه البيانات مطلوبة لاستخدام تطبيقك، أو هل يمكن للمستخدمِين اختيار عدم جمعها؟ / يمكن للمستخدمِين اختيار جمع هذه البيانات أو عدم جمعها'
  },
  {
    suffix: 'DATA_USAGE_USER_CONTROL',
    rId: 'PSL_DATA_USAGE_USER_CONTROL_REQUIRED',
    req: 'SINGLE_CHOICE',
    labelSuffix: 'هل هذه البيانات مطلوبة لاستخدام تطبيقك، أو هل يمكن للمستخدمِين اختيار عدم جمعها؟ / جمع البيانات مطلوب (لا يمكن للمستخدمِين إيقاف عملية جمع البيانات)'
  },
  {
    suffix: 'DATA_USAGE_COLLECTION_PURPOSE',
    rId: 'PSL_APP_FUNCTIONALITY',
    req: 'MULTIPLE_CHOICE',
    labelSuffix: 'لماذا يتم جمع بيانات المستخدمين هذه؟ اختَر جميع الإجابات المناسبة. / وظائف التطبيق'
  },
  {
    suffix: 'DATA_USAGE_COLLECTION_PURPOSE',
    rId: 'PSL_ANALYTICS',
    req: 'MULTIPLE_CHOICE',
    labelSuffix: 'لماذا يتم جمع بيانات المستخدمين هذه؟ اختَر جميع الإجابات المناسبة. / إحصاءات'
  },
  {
    suffix: 'DATA_USAGE_COLLECTION_PURPOSE',
    rId: 'PSL_DEVELOPER_COMMUNICATIONS',
    req: 'MULTIPLE_CHOICE',
    labelSuffix: 'لماذا يتم جمع بيانات المستخدمين هذه؟ اختَر جميع الإجابات المناسبة. / مراسلات المطوّر'
  },
  {
    suffix: 'DATA_USAGE_COLLECTION_PURPOSE',
    rId: 'PSL_FRAUD_PREVENTION_SECURITY',
    req: 'MULTIPLE_CHOICE',
    labelSuffix: 'لماذا يتم جمع بيانات المستخدمين هذه؟ اختَر جميع الإجابات المناسبة. / منع الاحتيال والأمان والامتثال'
  },
  {
    suffix: 'DATA_USAGE_COLLECTION_PURPOSE',
    rId: 'PSL_ADVERTISING',
    req: 'MULTIPLE_CHOICE',
    labelSuffix: 'لماذا يتم جمع بيانات المستخدمين هذه؟ اختَر جميع الإجابات المناسبة. / الإعلان أو التسويق'
  },
  {
    suffix: 'DATA_USAGE_COLLECTION_PURPOSE',
    rId: 'PSL_PERSONALIZATION',
    req: 'MULTIPLE_CHOICE',
    labelSuffix: 'لماذا يتم جمع بيانات المستخدمين هذه؟ اختَر جميع الإجابات المناسبة. / تخصيص'
  },
  {
    suffix: 'DATA_USAGE_COLLECTION_PURPOSE',
    rId: 'PSL_ACCOUNT_MANAGEMENT',
    req: 'MULTIPLE_CHOICE',
    labelSuffix: 'لماذا يتم جمع بيانات المستخدمين هذه؟ اختَر جميع الإجابات المناسبة. / إدارة الحساب'
  },
  {
    suffix: 'DATA_USAGE_SHARING_PURPOSE',
    rId: 'PSL_APP_FUNCTIONALITY',
    req: 'MULTIPLE_CHOICE',
    labelSuffix: 'لماذا تتم مشاركة بيانات المستخدمين هذه؟ اختَر جميع الإجابات المناسبة. / وظائف التطبيق'
  },
  {
    suffix: 'DATA_USAGE_SHARING_PURPOSE',
    rId: 'PSL_ANALYTICS',
    req: 'MULTIPLE_CHOICE',
    labelSuffix: 'لماذا تتم مشاركة بيانات المستخدمين هذه؟ اختَر جميع الإجابات المناسبة. / إحصاءات'
  },
  {
    suffix: 'DATA_USAGE_SHARING_PURPOSE',
    rId: 'PSL_DEVELOPER_COMMUNICATIONS',
    req: 'MULTIPLE_CHOICE',
    labelSuffix: 'لماذا تتم مشاركة بيانات المستخدمين هذه؟ اختَر جميع الإجابات المناسبة. / مراسلات المطوّر'
  },
  {
    suffix: 'DATA_USAGE_SHARING_PURPOSE',
    rId: 'PSL_FRAUD_PREVENTION_SECURITY',
    req: 'MULTIPLE_CHOICE',
    labelSuffix: 'لماذا تتم مشاركة بيانات المستخدمين هذه؟ اختَر جميع الإجابات المناسبة. / منع الاحتيال والأمان والامتثال'
  },
  {
    suffix: 'DATA_USAGE_SHARING_PURPOSE',
    rId: 'PSL_ADVERTISING',
    req: 'MULTIPLE_CHOICE',
    labelSuffix: 'لماذا تتم مشاركة بيانات المستخدمين هذه؟ اختَر جميع الإجابات المناسبة. / الإعلان أو التسويق'
  },
  {
    suffix: 'DATA_USAGE_SHARING_PURPOSE',
    rId: 'PSL_PERSONALIZATION',
    req: 'MULTIPLE_CHOICE',
    labelSuffix: 'لماذا تتم مشاركة بيانات المستخدمين هذه؟ اختَر جميع الإجابات المناسبة. / تخصيص'
  },
  {
    suffix: 'DATA_USAGE_SHARING_PURPOSE',
    rId: 'PSL_ACCOUNT_MANAGEMENT',
    req: 'MULTIPLE_CHOICE',
    labelSuffix: 'لماذا تتم مشاركة بيانات المستخدمين هذه؟ اختَر جميع الإجابات المناسبة. / إدارة الحساب'
  }
];

function generateComplete783RowPlayConsoleCsv(answersMap: Record<string, string>): string {
  const lines: string[] = [HEADER_ROW];

  // 1. Add General Rows (2..23)
  for (const row of GENERAL_ROWS) {
    const key = `${row.qId}|${row.rId}`;
    const val = answersMap[key] ?? '';
    lines.push(`${row.qId},${row.rId},${val},${row.req},${row.label}`);
  }

  // 2. Add 38 Data Types Rows (24..61)
  for (const dt of DATA_TYPES) {
    const key = `${dt.categoryId}|${dt.typeId}`;
    const val = answersMap[key] ?? '';
    const label = `${dt.catLabel} / ${dt.shortLabel}`;
    lines.push(`${dt.categoryId},${dt.typeId},${val},MULTIPLE_CHOICE,${label}`);
  }

  // 3. Add 38 * 19 = 722 Usage Response Rows (62..783)
  for (const dt of DATA_TYPES) {
    for (const sub of USAGE_SUBROWS) {
      const qId = `PSL_DATA_USAGE_RESPONSES:${dt.typeId}:${sub.suffix}`;
      const key = `${qId}|${sub.rId}`;
      const val = answersMap[key] ?? '';
      const label = `استخدام البيانات ومعالجتها (${dt.shortLabel}) / ${sub.labelSuffix}`;
      lines.push(`${qId},${sub.rId},${val},${sub.req},${label}`);
    }
  }

  return lines.join('\r\n') + '\r\n';
}

/**
 * 1. Primary 783-Row CSV matched 100% to Google Play Console's template (`data_safety_export.csv`)
 * Includes all 783 rows + PSL_DATA_USAGE_RESPONSES for Name, Phone, and Approximate Location
 * so Play Console NEVER throws "تعذّر العثور على ردّ على السؤال PSL_DATA_USAGE_RESPONSES."
 */
export function buildPlayConsoleDataSafetyQuickCsv(): string {
  const answers: Record<string, string> = {
    'PSL_DATA_COLLECTION_COLLECTS_PERSONAL_DATA|': 'true',
    'PSL_DATA_COLLECTION_ENCRYPTED_IN_TRANSIT|': 'true',
    'PSL_SUPPORTED_ACCOUNT_CREATION_METHODS|PSL_ACM_NONE': 'true',
    'PSL_DATA_TYPES_PERSONAL|PSL_NAME': 'true',
    'PSL_DATA_TYPES_PERSONAL|PSL_PHONE': 'true',
    'PSL_DATA_TYPES_LOCATION|PSL_APPROX_LOCATION': 'true',

    // PSL_NAME usage responses
    'PSL_DATA_USAGE_RESPONSES:PSL_NAME:PSL_DATA_USAGE_COLLECTION_AND_SHARING|PSL_DATA_USAGE_ONLY_COLLECTED': 'true',
    'PSL_DATA_USAGE_RESPONSES:PSL_NAME:PSL_DATA_USAGE_EPHEMERAL|': 'false',
    'PSL_DATA_USAGE_RESPONSES:PSL_NAME:DATA_USAGE_USER_CONTROL|PSL_DATA_USAGE_USER_CONTROL_OPTIONAL': 'true',
    'PSL_DATA_USAGE_RESPONSES:PSL_NAME:DATA_USAGE_COLLECTION_PURPOSE|PSL_APP_FUNCTIONALITY': 'true',

    // PSL_PHONE usage responses
    'PSL_DATA_USAGE_RESPONSES:PSL_PHONE:PSL_DATA_USAGE_COLLECTION_AND_SHARING|PSL_DATA_USAGE_ONLY_COLLECTED': 'true',
    'PSL_DATA_USAGE_RESPONSES:PSL_PHONE:PSL_DATA_USAGE_EPHEMERAL|': 'false',
    'PSL_DATA_USAGE_RESPONSES:PSL_PHONE:DATA_USAGE_USER_CONTROL|PSL_DATA_USAGE_USER_CONTROL_OPTIONAL': 'true',
    'PSL_DATA_USAGE_RESPONSES:PSL_PHONE:DATA_USAGE_COLLECTION_PURPOSE|PSL_APP_FUNCTIONALITY': 'true',

    // PSL_APPROX_LOCATION usage responses
    'PSL_DATA_USAGE_RESPONSES:PSL_APPROX_LOCATION:PSL_DATA_USAGE_COLLECTION_AND_SHARING|PSL_DATA_USAGE_ONLY_COLLECTED': 'true',
    'PSL_DATA_USAGE_RESPONSES:PSL_APPROX_LOCATION:PSL_DATA_USAGE_EPHEMERAL|': 'false',
    'PSL_DATA_USAGE_RESPONSES:PSL_APPROX_LOCATION:DATA_USAGE_USER_CONTROL|PSL_DATA_USAGE_USER_CONTROL_OPTIONAL': 'true',
    'PSL_DATA_USAGE_RESPONSES:PSL_APPROX_LOCATION:DATA_USAGE_COLLECTION_PURPOSE|PSL_APP_FUNCTIONALITY': 'true'
  };

  return generateComplete783RowPlayConsoleCsv(answers);
}

/**
 * 2. Alternative 783-Row CSV (With Account Creation + Deletion URL on GitHub/Vercel)
 */
export function buildPlayConsoleDataSafetyFullCsv(): string {
  const deletionUrl = 'https://chifablida-create.github.io/khadam-dz/privacy';
  const answers: Record<string, string> = {
    'PSL_DATA_COLLECTION_COLLECTS_PERSONAL_DATA|': 'true',
    'PSL_DATA_COLLECTION_ENCRYPTED_IN_TRANSIT|': 'true',
    'PSL_SUPPORTED_ACCOUNT_CREATION_METHODS|PSL_ACM_USER_ID_PASSWORD': 'true',
    'PSL_ACCOUNT_DELETION_URL|': deletionUrl,
    'PSL_SUPPORT_DATA_DELETION_BY_USER|DATA_DELETION_YES': 'true',
    'PSL_DATA_DELETION_URL|': deletionUrl,
    'PSL_DATA_TYPES_PERSONAL|PSL_NAME': 'true',
    'PSL_DATA_TYPES_PERSONAL|PSL_PHONE': 'true',
    'PSL_DATA_TYPES_LOCATION|PSL_APPROX_LOCATION': 'true',

    // PSL_NAME usage responses
    'PSL_DATA_USAGE_RESPONSES:PSL_NAME:PSL_DATA_USAGE_COLLECTION_AND_SHARING|PSL_DATA_USAGE_ONLY_COLLECTED': 'true',
    'PSL_DATA_USAGE_RESPONSES:PSL_NAME:PSL_DATA_USAGE_EPHEMERAL|': 'false',
    'PSL_DATA_USAGE_RESPONSES:PSL_NAME:DATA_USAGE_USER_CONTROL|PSL_DATA_USAGE_USER_CONTROL_OPTIONAL': 'true',
    'PSL_DATA_USAGE_RESPONSES:PSL_NAME:DATA_USAGE_COLLECTION_PURPOSE|PSL_APP_FUNCTIONALITY': 'true',

    // PSL_PHONE usage responses
    'PSL_DATA_USAGE_RESPONSES:PSL_PHONE:PSL_DATA_USAGE_COLLECTION_AND_SHARING|PSL_DATA_USAGE_ONLY_COLLECTED': 'true',
    'PSL_DATA_USAGE_RESPONSES:PSL_PHONE:PSL_DATA_USAGE_EPHEMERAL|': 'false',
    'PSL_DATA_USAGE_RESPONSES:PSL_PHONE:DATA_USAGE_USER_CONTROL|PSL_DATA_USAGE_USER_CONTROL_OPTIONAL': 'true',
    'PSL_DATA_USAGE_RESPONSES:PSL_PHONE:DATA_USAGE_COLLECTION_PURPOSE|PSL_APP_FUNCTIONALITY': 'true',

    // PSL_APPROX_LOCATION usage responses
    'PSL_DATA_USAGE_RESPONSES:PSL_APPROX_LOCATION:PSL_DATA_USAGE_COLLECTION_AND_SHARING|PSL_DATA_USAGE_ONLY_COLLECTED': 'true',
    'PSL_DATA_USAGE_RESPONSES:PSL_APPROX_LOCATION:PSL_DATA_USAGE_EPHEMERAL|': 'false',
    'PSL_DATA_USAGE_RESPONSES:PSL_APPROX_LOCATION:DATA_USAGE_USER_CONTROL|PSL_DATA_USAGE_USER_CONTROL_OPTIONAL': 'true',
    'PSL_DATA_USAGE_RESPONSES:PSL_APPROX_LOCATION:DATA_USAGE_COLLECTION_PURPOSE|PSL_APP_FUNCTIONALITY': 'true'
  };
  return generateComplete783RowPlayConsoleCsv(answers);
}

/**
 * 3. Google Play Console - Closed Testing Testers Email List CSV
 */
export const DEFAULT_TESTERS_EMAILS: string[] = [
  'teniniilhem@gmail.com',
  'ameurali.dz01@gmail.com',
  'khadam.dz.test01@gmail.com',
  'khadam.dz.test02@gmail.com',
  'khadam.dz.test03@gmail.com',
  'khadam.dz.test04@gmail.com',
  'khadam.dz.test05@gmail.com',
  'khadam.dz.test06@gmail.com',
  'khadam.dz.test07@gmail.com',
  'khadam.dz.test08@gmail.com',
  'khadam.dz.test09@gmail.com',
  'khadam.dz.test10@gmail.com',
  'khadam.dz.test11@gmail.com',
  'khadam.dz.test12@gmail.com',
  'khadam.dz.test13@gmail.com',
  'khadam.dz.test14@gmail.com',
  'khadam.dz.test15@gmail.com',
  'khadam.dz.test16@gmail.com',
  'khadam.dz.test17@gmail.com',
  'khadam.dz.test18@gmail.com',
  'khadam.dz.test19@gmail.com',
  'khadam.dz.test20@gmail.com'
];

export function buildPlayConsoleTestersCsv(rawEmailsText?: string): string {
  const sourceLines = rawEmailsText
    ? rawEmailsText.split(/[\r\n,;]+/)
    : DEFAULT_TESTERS_EMAILS;

  const cleanEmails = Array.from(
    new Set(
      sourceLines
        .map((line) => line.trim().toLowerCase())
        .filter((email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    )
  );

  return cleanEmails.join('\r\n') + '\r\n';
}

/**
 * Triggers a clean mobile-compatible CSV file download (never appends .html)
 */
export function downloadCsvFileOnPhone(fileName: string, csvContent: string): void {
  const safeName = fileName.endsWith('.csv') ? fileName : `${fileName}.csv`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.setAttribute('download', safeName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
}

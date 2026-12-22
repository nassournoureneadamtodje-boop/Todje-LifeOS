(function () {
    "use strict";

    const languages = {
        "English": "en",
        "Français": "fr",
        "العربية": "ar"
    };

    const dictionary = {
        "Overview": ["Vue d'ensemble", "نظرة عامة"],
        "Dashboard": ["Tableau de bord", "لوحة التحكم"],
        "Activities": ["Activités", "الأنشطة"],
        "Calendar": ["Calendrier", "التقويم"],
        "Journal": ["Journal", "اليوميات"],
        "Goals": ["Objectifs", "الأهداف"],
        "Settings": ["Paramètres", "الإعدادات"],
        "Profile": ["Profil", "الملف الشخصي"],
        "Today": ["Aujourd'hui", "اليوم"],
        "Tomorrow": ["Demain", "غداً"],
        "Recurring": ["Récurrentes", "متكررة"],
        "Personal journal": ["Journal personnel", "اليوميات الشخصية"],
        "Reflect, understand and improve.": ["Réfléchir, comprendre et progresser.", "تأمل وافهم وتطور."],
        "Reflections": ["Réflexions", "التأملات"],
        "Reports": ["Rapports", "التقارير"],
        "My goals": ["Mes objectifs", "أهدافي"],
        "Your ambitions": ["Vos ambitions", "طموحاتك"],
        "Active": ["Actifs", "نشطة"],
        "Achieved": ["Atteints", "محققة"],
        "Progress": ["Progression", "التقدم"],
        "In progress": ["En cours", "قيد التنفيذ"],
        "Goal name": ["Nom de l'objectif", "اسم الهدف"],
        "Target date": ["Date cible", "التاريخ المستهدف"],
        "Why is this important?": ["Pourquoi est-ce important ?", "لماذا هذا مهم؟"],
        "Create goal": ["Créer un objectif", "إنشاء هدف"],
        "+ New goal": ["+ Nouvel objectif", "+ هدف جديد"],
        "Turn ambitions into achievements.": ["Transformez vos ambitions en réussites.", "حوّل طموحاتك إلى إنجازات."],
        "Create your first goal.": ["Créez votre premier objectif.", "أنشئ هدفك الأول."],
        "Plan your time. Stay consistent.": ["Planifiez votre temps. Restez constant.", "نظم وقتك وحافظ على استمراريتك."],
        "+ Activity": ["+ Activité", "+ نشاط"],
        "Daily completion": ["Réalisation quotidienne", "الإنجاز اليومي"],
        "Save changes": ["Enregistrer les modifications", "حفظ التغييرات"],
        "Save": ["Enregistrer", "حفظ"],
        "Cancel": ["Annuler", "إلغاء"],
        "Edit": ["Modifier", "تعديل"],
        "Delete": ["Supprimer", "حذف"],
        "Archive": ["Archiver", "أرشفة"],
        "Less": ["Moins", "أقل"],
        "More": ["Plus", "أكثر"],
        "Mon": ["Lun", "الإثنين"],
        "Tue": ["Mar", "الثلاثاء"],
        "Wed": ["Mer", "الأربعاء"],
        "Thu": ["Jeu", "الخميس"],
        "Fri": ["Ven", "الجمعة"],
        "Sat": ["Sam", "السبت"],
        "Sun": ["Dim", "الأحد"]
    };

    function language() {
        return languages[
            localStorage.getItem("todje-language")
        ] || "en";
    }

    function translate(value) {
        const entry = Object.hasOwn(dictionary, value)
            ? dictionary[value] : null;

        if (!entry) return value;

        return language() === "fr" ? entry[0] :
               language() === "ar" ? entry[1] : value;
    }

    window.TodjeI18n = {
        language,
        translate,
        locale() {
            return {
                en: "en-GB",
                fr: "fr-FR",
                ar: "ar"
            }[language()];
        }
    };

    window.tj = translate;

})();

const todjeExtraLabels = {
    "New journal entry":["Nouvelle entrée","إدخال جديد"],
    "Journal history":["Historique du journal","سجل اليوميات"],
    "What did you learn today?":["Qu'avez-vous appris aujourd'hui ?","ماذا تعلمت اليوم؟"],
    "Tomorrow's objectives":["Objectifs de demain","أهداف الغد"],
    "Today's achievements":["Réalisations du jour","إنجازات اليوم"],
    "Save entry":["Enregistrer","حفظ"],
    "No entries yet.":["Aucune entrée.","لا توجد إدخالات."],
    "Date":["Date","التاريخ"],
    "Title":["Titre","العنوان"],
    "Challenges":["Défis","التحديات"],
    "Daily schedule":["Programme quotidien","الجدول اليومي"],
    "Recurring activities":["Activités récurrentes","الأنشطة المتكررة"],
    "No activities planned.":["Aucune activité prévue.","لا توجد أنشطة مخططة."],
    "No activities recorded.":["Aucune activité enregistrée.","لا توجد أنشطة مسجلة."],
    "What do you want to achieve?":["Que souhaitez-vous accomplir ?","ماذا تريد أن تحقق؟"],
    "Goal progress":["Progression de l'objectif","تقدم الهدف"],
    "Not specified":["Non renseigné","غير محدد"],
    "Target":["Objectif","الهدف"],
    "Edit activity":["Modifier l'activité","تعديل النشاط"],
    "Start time":["Heure de début","وقت البدء"],
    "End time":["Heure de fin","وقت الانتهاء"],
    "Repeat":["Répéter","التكرار"],
    "Notes":["Notes","ملاحظات"],
    "Every day":["Chaque jour","كل يوم"],
    "Weekdays":["Jours ouvrables","أيام العمل"],
    "Weekends":["Week-ends","عطلة نهاية الأسبوع"]
};

const todjeBaseTranslate = window.tj;

window.tj = function(value){
    const language = TodjeI18n.language();
    const entry = todjeExtraLabels[value];

    if(entry && language !== "en"){
        return entry[language === "fr" ? 0 : 1];
    }

    return todjeBaseTranslate(value);
};


Object.assign(todjeExtraLabels,{
    "Calendar":["Calendrier","التقويم"],
    "Previous month":["Mois précédent","الشهر السابق"],
    "Next month":["Mois suivant","الشهر التالي"],
    "Activity history":["Historique des activités","سجل الأنشطة"],
    "No activities recorded.":["Aucune activité enregistrée.","لا توجد أنشطة مسجلة."],
    "Completed":["Terminé","مكتمل"],
    "Active days":["Jours actifs","الأيام النشطة"],
    "Less":["Moins","أقل"],
    "More":["Plus","أكثر"]
});


Object.assign(todjeExtraLabels,{
    "Sign in":["Se connecter","تسجيل الدخول"],
    "Sign in - Todje":["Connexion - Todje","تسجيل الدخول - Todje"],
    "Small steps.":["Petits pas.","خطوات صغيرة."],
    "Great things.":["Grandes réalisations.","إنجازات عظيمة."],
    "Make every day count.":["Faites de chaque jour une réussite.","اجعل لكل يوم قيمة."],
    "Get started":["Commencer","ابدأ الآن"],
    "Welcome to your workspace.":["Bienvenue dans votre espace personnel.","مرحباً بك في مساحتك الشخصية."],
    "Email":["Adresse e-mail","البريد الإلكتروني"],
    "Password":["Mot de passe","كلمة المرور"],
    "Enter your email":["Saisissez votre adresse e-mail","أدخل بريدك الإلكتروني"],
    "Enter your password":["Saisissez votre mot de passe","أدخل كلمة المرور"],
    "Continue":["Continuer","متابعة"],
    "Back to home":["Retour à l'accueil","العودة إلى الرئيسية"],
    "Show password":["Afficher le mot de passe","إظهار كلمة المرور"],
    "Hide password":["Masquer le mot de passe","إخفاء كلمة المرور"],
    "Invalid request.":["Requête invalide.","طلب غير صالح."],
    "Incorrect email or password.":["Adresse e-mail ou mot de passe incorrect.","البريد الإلكتروني أو كلمة المرور غير صحيحة."],
    "Too many attempts. Try again in 15 minutes.":["Trop de tentatives. Réessayez dans 15 minutes.","محاولات كثيرة. حاول مجدداً بعد 15 دقيقة."],
    "Language":["Langue","اللغة"]
});


Object.assign(todjeExtraLabels,{
    "Create account":["Créer un compte","إنشاء حساب"],
    "Start your journey with Todje.":["Commencez votre parcours avec Todje.","ابدأ رحلتك مع Todje."],
    "Full name":["Nom complet","الاسم الكامل"],
    "Enter your full name":["Saisissez votre nom complet","أدخل اسمك الكامل"],
    "Confirm password":["Confirmer le mot de passe","تأكيد كلمة المرور"],
    "Confirm your password":["Confirmez votre mot de passe","أكد كلمة المرور"],
    "Create a strong password":["Créez un mot de passe sécurisé","أنشئ كلمة مرور قوية"],
    "Already have an account?":["Vous avez déjà un compte ?","هل لديك حساب بالفعل؟"],
    "Don't have an account?":["Vous n'avez pas de compte ?","ليس لديك حساب؟"],
    "Passwords do not match.":["Les mots de passe ne correspondent pas.","كلمتا المرور غير متطابقتين."]
});


Object.assign(todjeExtraLabels,{
    "Sign in to another Todje account.":[
        "Connectez-vous à un autre compte Todje.",
        "سجل الدخول إلى حساب Todje آخر."
    ],
    "Use another account":[
        "Utiliser un autre compte",
        "استخدام حساب آخر"
    ],
    "Create a new account":[
        "Créer un nouveau compte",
        "إنشاء حساب جديد"
    ]
});


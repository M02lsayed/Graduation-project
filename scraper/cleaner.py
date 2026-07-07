import pandas as pd

# قراءة الملف الأصلي
print("Reading data...")
import os
current_dir = os.path.dirname(os.path.abspath(__file__))
parent_dir = os.path.dirname(current_dir)
df = pd.read_excel(os.path.join(parent_dir, "data", "cars.xlsx"))

print(f"Total cars before cleaning: {len(df)}")

# 1. إزالة السيارات المكررة بناءً على الرابط
df = df.drop_duplicates(subset=["URL"])

# حذف الماركات الخاطئة (المشكوك فيها)
suspicious_brands = [
    'Sportage', 'C 180', 'Sl Roadster', 'Mg 5', 'Fortuner', 'Kodiaq', 'Land Cruiser', 'Slk 55 Amg', 'Song Plus', '3008', 'Formentor', 'Ibiza', 'Evoque', 'Rox 01', 'Eclipse Cross', 'Tipo', 'Tiguan', 'Elantra Cn7', 'Classic', 'Xpander Cross', 'E 200', 'Eclipse', 'Tiggo 7', 'Sel 300', 'Byd Song L', 'Kaiyi X3 Pro', 'Domy', 'T5+Evo', 'Hrv', 'Mercedes Benz Gla 200', 'Avante', '200', 'Seltos', 'E Pace', 'Glc 300', 'Smart 3', 'E 300', 'Avatr 12', 'Sorento', 'Tucson Gdi', 'Tiggo 8 Pro Max', 'Trooper', 'Sunny', 'E 200 Amg', 'X1', 'Other Cupra', 'K3', 'Id 4', 'E Tron', 'A5', 'Zeekr 7X', 'Xiaomi Yu7',
    'Lincoln', 'Jmc', 'Foton', 'Acura', 'Wingamm', 'Im', 'Li Auto', 'Perodua', 'Tata', 'Voyah', 'Smart', 'Scion', 'Kinglong', 'Sandstorm', 'Aito', 'Infiniti', 'Optra', 'Sokon', 'Lancia', 'Gaz'
]
df = df[~df['Brand'].isin(suspicious_brands)]

# تصحيح وتعديل أسماء الماركات
brand_replacements = {
    "Moris Garage": "MG",
    "Volks Wagen": "Volkswagen",
    "Bmw": "BMW",
    "Byd": "BYD",
    "Jac": "JAC",
    "Baic": "BAIC",
    "Dfm": "DFM",
    "Gac": "GAC",
    "Gmc": "GMC",
    "Lynkco": "Lynk & Co",
    "Dfsk": "DFSK",
    "Alpha Romeo": "Alfa Romeo",
    "Kgm": "KGM",
    "Kyc": "KYC",
    "Faw": "FAW",
    "Ds": "DS",
    "Ssang Yong": "SsangYong"
}
df['Brand'] = df['Brand'].replace(brand_replacements)

# 2. تنظيف السعر (إزالة كلمة 'جنيه' والفواصل وتحويله إلى رقم)
if "Price" in df.columns:
    df["Price"] = df["Price"].astype(str).str.replace("جنيه", "").str.replace(",", "").str.strip()
    df["Price"] = pd.to_numeric(df["Price"], errors="coerce")

# 3. تنظيف الكيلومترات (تحويلها إلى رقم)
if "Kilometers" in df.columns:
    df["Kilometers"] = df["Kilometers"].astype(str).str.replace(",", "").str.strip()
    df["Kilometers"] = pd.to_numeric(df["Kilometers"], errors="coerce")

# 4. تنظيف الموديل (السنة)
if "Year" in df.columns:
    df["Year"] = pd.to_numeric(df["Year"], errors="coerce")
    df = df[df["Year"] != 2027]  # حذف السيارات التي سنة الصنع الخاصة بها 2027

# إضافة ميزات إضافية (عمر السيارة)
# Removed car_age as requested

print(f"Total cars after cleaning: {len(df)}")

# 5. إضافة ID مخصص لكل سيارة (رقم متسلسل 5 خانات + رقم الإعلان من الرابط)
# استخراج رقم الإعلان من نهاية الرابط
post_ids = df["URL"].astype(str).str.split("/").str[-1]

# إنشاء رقم متسلسل من 5 خانات (00001, 00002, ...)
sequential_numbers = [f"{i:05d}" for i in range(1, len(df) + 1)]

# دمج الرقم المتسلسل مع رقم الإعلان
custom_ids = [f"{seq}{pid}" for seq, pid in zip(sequential_numbers, post_ids)]

# إدراج العمود في بداية الجدول (الترتيب 0)
df.insert(0, 'ID', custom_ids)

# 6. حذف سيارات محددة بناءً على قائمة الـ ID
ids_to_remove = [
    "131567211265", "135217209154", "090547228608", "128617212616", "121877216300",
    "094517227705", "034787239332", "115827219399", "137497207837", "154677197645",
    "119017217851", "131197211434", "032037236391", "062087230344", "092527228164",
    "104577224333", "129907208352", "131357211364", "136597204879", "137547207827",
    "150367197319", "102757225158", "047357237040", "046687237193", "106807223575",
    "152697196280", "128337212800", "141707205574", "150067200978", "111337221761",
    "034997192876", "118887217942", "144597199939", "080827230498", "117407215214",
    "065497233493", "023737240881", "106787223581", "040197238386", "124127211994",
    "056727235318", "108607222819", "035327235529", "136157208647", "118037218424",
    "127307213495", "132047211030", "067657233109", "069617232745", "075807016070",
    "036157239059", "059597234709", "147327202512", "082747230128", "105817223872",
    "113257217285", "141837205456", "088377225321", "044387237528", "152597199437",
    "144877200495", "135297209119", "139747203041", "088217225501", "043687237561",
    "112247221235", "005557239173", "055767235561", "109527222492", "142437205061",
    "139907206674", "060937234406", "123457215458", "126467213919", "141437205648",
    "153257198904", "127267213551", "004727242684", "040547238220", "149027201545",
    "061937230588", "109907222286", "025787240600", "030567239955", "093517224648",
    "116667219060", "035577239197",
    "070407232599", "041877238026", "078187230995", "138367205482", "017797237833", "109747219488"
]
df = df[~df['ID'].isin(ids_to_remove)]

# حفظ البيانات النظيفة (كل السيارات) في ملف جديد
output_path = os.path.join(parent_dir, "data", "cars_cleaned.xlsx")
df.to_excel(output_path, index=False)
print(f"Cleaned file (all cars) saved successfully to: {output_path}")

# فصل السيارات الجديدة (التي كيلومتراتها 0 أو غير موجودة) وحفظها في ملف منفصل
new_cars_df = df[(df["Kilometers"] == 0) | (df["Kilometers"].isna())]
import os
new_car_dir = os.path.join(parent_dir, "new_car")
os.makedirs(new_car_dir, exist_ok=True)
new_cars_path = os.path.join(new_car_dir, "new_cars.xlsx")
if not new_cars_df.empty:
    new_cars_df.to_excel(new_cars_path, index=False)
    print(f"New cars saved successfully to: {new_cars_path} (Total: {len(new_cars_df)})")
else:
    print("No new cars found to save.")

# فصل السيارات المستعملة (التي كيلومتراتها أكبر من 0) وحفظها في ملف منفصل
used_cars_df = df[df["Kilometers"] > 0]

# إحصائيات وحذف للسيارات المستعملة حسب الشروط المطلوبة
total_used_before = len(used_cars_df)
price_less_35k_mask = used_cars_df["Price"] < 35000
count_less_35k = price_less_35k_mask.sum()

year_2021_kilo_1000_mask = (used_cars_df["Year"] == 2021) & (used_cars_df["Kilometers"] <= 1000)
count_2021_kilo_1000 = year_2021_kilo_1000_mask.sum()

kilo_less_1000_mask = used_cars_df["Kilometers"] < 1000
count_kilo_less_1000 = kilo_less_1000_mask.sum()

year_le_2021_kilo_le_1000_mask = (used_cars_df["Year"] <= 2021) & (used_cars_df["Kilometers"] <= 1000)
count_year_le_2021_kilo_le_1000 = year_le_2021_kilo_le_1000_mask.sum()

year_gt_2026_mask = used_cars_df["Year"] > 2026
count_year_gt_2026 = year_gt_2026_mask.sum()

year_lt_1990_mask = used_cars_df["Year"] < 1990
count_year_lt_1990 = year_lt_1990_mask.sum()

import datetime
current_year = datetime.datetime.now().year

duplicates_mask = used_cars_df.duplicated(subset=["Brand", "Model", "Year", "Kilometers", "Price"], keep='first')
count_duplicates = duplicates_mask.sum()

age_5_kilo_5000_mask = ((current_year - used_cars_df["Year"]) >= 5) & (used_cars_df["Kilometers"] < 5000)
count_age_5_kilo_5000 = age_5_kilo_5000_mask.sum()

age_le_2_kilo_gt_100k_mask = ((2026 - used_cars_df["Year"]) <= 2) & (used_cars_df["Kilometers"] > 100000)
count_age_le_2_kilo_gt_100k = age_le_2_kilo_gt_100k_mask.sum()

print("\n--- Used Cars Statistics Before Deletion ---")
print(f"Total used cars before deletion: {total_used_before}")
print(f"Used cars with price < 35,000 EGP: {count_less_35k}")
print(f"Used cars (Year 2021 & KM <= 1000): {count_2021_kilo_1000}")
print(f"Used cars (KM < 1000): {count_kilo_less_1000}")
print(f"Used cars (Year <= 2021 & KM <= 1000): {count_year_le_2021_kilo_le_1000}")
print(f"Used cars (Year > 2026): {count_year_gt_2026}")
print(f"Used cars (Year < 1990): {count_year_lt_1990}")
print(f"Used cars (Exact Duplicates): {count_duplicates}")
print(f"Used cars (Age >= 5 & KM < 5000): {count_age_5_kilo_5000}")
print(f"Used cars (Age <= 2 & KM > 100k): {count_age_le_2_kilo_gt_100k}")
print("----------------------------------------------\n")

# تطبيق الحذف
used_cars_df = used_cars_df[~price_less_35k_mask & ~year_2021_kilo_1000_mask & ~kilo_less_1000_mask & ~year_le_2021_kilo_le_1000_mask & ~year_gt_2026_mask & ~year_lt_1990_mask & ~duplicates_mask & ~age_5_kilo_5000_mask & ~age_le_2_kilo_gt_100k_mask]
used_car_dir = os.path.join(parent_dir, "used_car")
os.makedirs(used_car_dir, exist_ok=True)
used_cars_path = os.path.join(used_car_dir, "used_cars.xlsx")
if not used_cars_df.empty:
    used_cars_df.to_excel(used_cars_path, index=False)
    print(f"Used cars saved successfully to: {used_cars_path} (Total: {len(used_cars_df)})")
else:
    print("No used cars found to save.")

# طباعة إحصائية بعدد السيارات لكل ماركة
print("\n--- Cars count by Brand ---")
print(df["Brand"].value_counts().to_string())
print("---------------------------\n")

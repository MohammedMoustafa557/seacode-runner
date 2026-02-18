# نستخدم نسخة Node.js كأساس
FROM node:18-bullseye

# تحديث النظام وتنزيل المترجمات (Python, Java, C++)
RUN apt-get update && apt-get install -y \
    python3 \
    g++ \
    default-jdk \
    && rm -rf /var/lib/apt/lists/*

# إعداد مجلد العمل
WORKDIR /app

# نسخ ملفات المشروع وتنزيل المكتبات
COPY package*.json ./
RUN npm install
RUN npm install -g ts-node typescript

# نسخ باقي الكود
COPY . .

# فتح البورت وتشغيل السيرفر
EXPOSE 3000
CMD ["node", "server.js"]
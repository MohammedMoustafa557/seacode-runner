const express = require('express');
const bodyParser = require('body-parser');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
app.use(bodyParser.json());
app.use(cors());

// دالة التنفيذ مع Timeout (عشان الكود ما يعلقش)
const runCommand = (command, callback) => {
    exec(command, { timeout: 8000 }, (error, stdout, stderr) => {
        if (error) {
            if (error.killed) return callback("Error: Time Limit Exceeded (5s)");
            return callback(stderr || error.message);
        }
        if (stderr) return callback(stderr);
        callback(stdout);
    });
};

app.post('/execute', (req, res) => {
    const { language, code } = req.body;
    if (!code) return res.json({ output: "No code provided" });

    // Render بيسمح بالكتابة فقط في /tmp
    const tempDir = '/tmp'; 
    const timestamp = Date.now();
    let fileName, command;

    try {
        switch (language.toLowerCase()) {
            case 'python':
            case 'python3':
                fileName = path.join(tempDir, `Main_${timestamp}.py`);
                fs.writeFileSync(fileName, code);
                command = `python3 ${fileName}`;
                break;

            case 'javascript':
            case 'nodejs':
                fileName = path.join(tempDir, `Main_${timestamp}.js`);
                fs.writeFileSync(fileName, code);
                command = `node ${fileName}`;
                break;

            case 'typescript':
                fileName = path.join(tempDir, `Main_${timestamp}.ts`);
                fs.writeFileSync(fileName, code);
                // بنستخدم ts-node لتشغيل الكود مباشرة
                command = `ts-node ${fileName}`;
                break;

            case 'cpp':
            case 'c++':
                const cppSource = path.join(tempDir, `Main_${timestamp}.cpp`);
                const cppExe = path.join(tempDir, `Main_${timestamp}.out`);
                fs.writeFileSync(cppSource, code);
                // تجميع ثم تشغيل
                command = `g++ ${cppSource} -o ${cppExe} && ${cppExe}`;
                break;

            case 'java':
                // في Java لازم اسم الملف يطابق اسم الكلاس
                // هنفترض إن المستخدم كاتب class Main
                // أو هنحفظ الملف باسم Main.java ونجبره يستخدم Main
                fileName = path.join(tempDir, "Main.java"); 
                fs.writeFileSync(fileName, code);
                // تجميع ثم تشغيل (بنحدد الـ classpath بـ -cp)
                command = `javac ${fileName} && java -cp ${tempDir} Main`;
                break;

            default:
                return res.json({ output: `Language '${language}' is not supported on this server.` });
        }

        // تنفيذ الأمر
        runCommand(command, (output) => {
            res.json({ output });
            
            // تنظيف الملفات (اختياري بس يفضل)
            try {
                if (fileName && fs.existsSync(fileName)) fs.unlinkSync(fileName);
                if (language === 'cpp' && fs.existsSync(path.join(tempDir, `Main_${timestamp}.out`))) {
                    fs.unlinkSync(path.join(tempDir, `Main_${timestamp}.out`));
                }
                if (language === 'java' && fs.existsSync(path.join(tempDir, "Main.class"))) {
                    fs.unlinkSync(path.join(tempDir, "Main.class"));
                }
            } catch (e) { /* تجاهل أخطاء الحذف */ }
        });

    } catch (e) {
        res.json({ output: "Server Error: " + e.message });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Multi-Language Runner is ready on port ${PORT}`));
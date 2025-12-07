const fs = require('fs');
const path = require('path');
const express = require('express'); // <-- Додаємо require('express')
const Survey = require('./db_utils');

const app = express();

let IS_ADMIN_LOGGED = false;


const PORT = 3342;

// Папка для збереження відповідей
const SURVEY_DIR = path.join(__dirname, 'survey')

// Переконуємось, що папка survey існує
if (!fs.existsSync(SURVEY_DIR)) {
    fs.mkdirSync(SURVEY_DIR);
    console.log('Створено папку: survey');
}

// Парсимо дані з форми (для login)
app.use(express.urlencoded({ extended: true }));
// ** [ЗМІНА] Парсимо JSON-дані для AJAX-запитів
app.use(express.json());




app.get('/jokes.txt', (req, res) => {
    res.sendFile(path.join(__dirname, 'jokes.txt'));
});

app.get('/table', (req, res) => {
    res.sendFile(path.join(__dirname, 'data_table.html'));
});


// Віддаємо головну сторінку
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'survey.html'));
});


app.get('/login', (req, res) => {
    res.send(`
        <form method="POST" action="/login" style="max-width:300px;margin:50px auto;font-size:18px;">
            <h2>Вхід адміністратора</h2>
            <label>Логін:</label><br>
            <input name="username" required><br><br>
            <label>Пароль:</label><br>
            <input type="password" name="password" required><br><br>
            <button type="submit">Увійти</button>
        </form>
    `);
});




app.delete('/admin/delete/:id', async (req, res) => {
    try {
        await Survey.findByIdAndDelete(req.params.id);
        res.status(200).send("Deleted");
    } catch (err) {
        console.error(err);
        res.status(500).send("Помилка видалення");
    }
});


// Статичні файли (CSS)
app.get('/style.css', (req, res) => {
    res.sendFile(path.join(__dirname, 'style.css'));
});


app.post('/login', (req, res) => {
    const { username, password } = req.body;
    console.log('user: ', username)
    console.log('password : ', password)

    if (username === 'admin' && password === '1234') {
        IS_ADMIN_LOGGED = true;
        return res.redirect('/admin');
    }

    res.send('<h1>Невірні дані</h1>');
});




function adminOnly(req, res, next) {
    console.log('is admin: ', IS_ADMIN_LOGGED)
    if (IS_ADMIN_LOGGED === true) {
        return next();
    }
    res.status(403).send('<h1>Доступ заборонено</h1>');
}


app.get('/admin', adminOnly, (req, res) => {
    res.sendFile(path.join(__dirname, 'admin.html'));
});

app.get('/admin/data', adminOnly, async (req, res) => {
    const list = await Survey.find({});
    res.json(list);
});
//
// app.delete('/admin/delete/:id', adminOnly, async (req, res) => {
//     try {
//         await Survey.findByIdAndDelete(req.params.id);
//         res.json({ success: true });
//     } catch (err) {
//         res.json({ success: false });
//     }
// });


app.get('/logout', (req, res) => {
    IS_ADMIN_LOGGED = false;
    res.redirect('/login');
});


// ** [ЗМІНА] Обробка відправки форми через AJAX/JSON
app.post('/', (req, res) => {
    const {body} = req
    // ** [УВАГА] req.body тепер містить об'єкт, розпарсений express.json()
    const data = {
        timestamp: new Date().toISOString(),
        name: body.name.trim(),
        email: body.email.trim(),
        answers: {
            q1: body.q1,
            q2: body.q2?.trim() || '(не вказано)',
            q3: body.q3,
            // q4 тепер завжди масив завдяки клієнтському коду, але перевірка не завадить
            q4: Array.isArray(body.q4) ? body.q4 : (body.q4 ? [body.q4] : []),
            q5: body.q5?.trim() || '(немає коментарів)'
        }
    };
    const dbData = new Survey(data)
    dbData.save().then(result => {
        console.log('Survey saved to DB: ', result)
    })

    // Формуємо ім’я файлу: 2025-11-28_15-47-32_Ivan_Petrenko.json
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 19).replace(/:/g, '-');
    const safeName = data.name.replace(/[^a-zA-Zа-яА-ЯіїєґІЇЄҐ0-9]/g, '_');
    const filename = `${dateStr}_${safeName}.json`;
    const filepath = path.join(SURVEY_DIR, filename);

    // Записуємо у файл
    fs.writeFile(filepath, JSON.stringify(data, null, 2), 'utf8', (err) => {
        if (err) {
            console.error('Помилка запису:', err);
            // ** [ЗМІНА] Надсилаємо JSON-відповідь про помилку
            return res.status(500).json({ message: 'Помилка сервера при записі файлу' });
        }

        console.log(`Збережено відповідь: ${filename}`);

        // ** [ЗМІНА] Надсилаємо JSON-відповідь про успіх для AJAX-запиту
        res.status(200).json({ message: 'Success', filename: filename, name: data.name });
    });
});

// Запуск сервера
app.listen(PORT, () => {
    console.log(`Сервер запущено: http://localhost:${PORT}`);
    console.log(`Відповіді зберігаються в папці: ${SURVEY_DIR}`);
});
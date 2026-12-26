# LIFERP (Life5RP)

Сборка RAGE:MP сервера Life5RP для команды разработки.

Репозиторий: [github.com/Life5rp/Liferp](https://github.com/Life5rp/Liferp)

## Быстрый старт

```bash
git clone https://github.com/Life5rp/Liferp.git
cd Liferp
```

### 1. База данных

1. Скопируйте `settings/mainDB.example.json` → `settings/mainDB.json`
2. Укажите свой MySQL-хост, базу, логин и пароль
3. Импортируйте дамп из `DB/` (если есть)
4. Выполните миграции из `DB/migrations/` (по порядку даты в имени файла)

Пример миграции для F10-настроек:

```sql
ALTER TABLE `chatcfg` MODIFY COLUMN `setting` MEDIUMTEXT NULL;
```

### 2. Сборка клиента

```bash
cd src_client
npm install
npm run build
```

### 3. Сборка CEF (при изменении интерфейса)

```bash
cd src_cef
npm install
npm run build
```

### 4. Сборка сервера

```bash
cd dotnet/resources
dotnet build NeptuneEvo.sln -c Debug -p:Platform=x64
```

### 5. Запуск

Запустите `ragemp-server.exe` из корня сборки.

## Обновление у друга

```bash
git pull origin master
```

После pull пересоберите клиент/CEF/сервер, если менялись соответствующие файлы.

## Что не коммитится

- `settings/mainDB.json` — локальные данные БД
- `mainDB.txt` — лог SQL
- `backups/`, `bin/`, `logs/`, `node_modules/`, артефакты сборки

## Доступ

Репозиторий **private**. Друг должен быть добавлен в организацию [Life5rp](https://github.com/Life5rp) или получить invite в репозиторий.

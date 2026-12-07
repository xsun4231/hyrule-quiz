# 数据管理子系统

用来更新「海拉鲁知识检定」的题目、图片和其他素材。网页版和命令行两种用法，规则、校验、备份完全共用一套代码，用哪个都一样。

| 文档 | 内容 |
|---|---|
| **本页** | 是什么、怎么启动、日常更新流程 |
| [网页版使用指南](网页版使用指南.md) | 每个页面怎么用 |
| [命令行参考](命令行参考.md) | 所有命令、参数、退出码、JSON 输出 |
| [数据格式与校验规则](数据格式与校验规则.md) | 每种数据的字段、取值、图片规格、导入文件格式、全部校验规则 |
| [架构与接口](架构与接口.md) | 代码结构、数据怎么存、写入流程、HTTP 接口、如何扩展 |
| [常见问题](常见问题.md) | 报错怎么办、撤销、冲突、图片处理 |

---

## 能管理什么

| 数据 | 存放位置（App 源码） | 能做什么 |
|---|---|---|
| 题目 | `src/data/questions.js` 的 `QUESTIONS` | 新增、修改、删除、批量导入（JSON / CSV）、导出 |
| 题组（首页答题模式） | `src/data/questions.js` 的 `SETS` | 新增、改名、删除（可把题目移到别的题组） |
| 作品角色头像（答题反馈里的小头像） | `src/data/cast.js` 的 `CAST` + `src/static/chars/cast/<id>.png` | 新增、改名 / 改作品、换图、删除 |
| 评价角色（答完给出的 12 个结果角色） | `src/utils/persona.js` 的 `PERSONAS` + `src/static/chars/<id>.png` | 改文案、徽章字和颜色、换形象图、删形象图 |
| 界面图标 | `src/static/icons/<名字>.svg` + `src/data/assets.js` 的 `ICONS` | 替换、新增、删除（还在用的不能删） |
| 素材登记（作品归属） | `src/data/assets.js` | 改「主要出自 / 也出现在 / 备注」 |

数据没有搬去数据库，仍然写在 App 自己的源码文件里。子系统只改这些文件里用标记包住的区块（见[架构与接口](架构与接口.md#数据怎么存)），所以：

- App 的构建方式不用变，`npm run pack:minitool` 照常打包；
- 手改源码依然可以，子系统下次读取时就能看到；
- 改动可以直接用 git 查看差异。

**不管的东西**：作品列表 `games.js`（固定的正作列表，很少变，手改即可）、评价角色的判定规则（写在 `persona.js` 代码里）、成绩单主题的配色（`card.js` 代码）。

---

## 快速开始

所有命令都在 `zelda-quiz/` 目录下运行，需要 Node.js 18 以上（当前环境 Node 24）。不需要额外安装依赖。

### 网页版

```bash
npm run admin:web
```

终端会打印一个网址，例如：

```
海拉鲁知识检定 · 数据管理（网页版）
  打开：http://127.0.0.1:5190/#token=3f9c…
```

`--open` 会自动用浏览器打开这个网址。如果没有打开，就把它完整复制到浏览器（`#token=…` 不能省，见[安全](#安全)）。关掉终端窗口或按 Ctrl+C 就停止服务。

换端口：`npm run admin -- serve --port 5191`。

### 命令行

```bash
npm run admin -- help                 # 全部命令
npm run admin -- status               # 数据概况 + 校验结果
npm run admin -- q list --game oot    # 看《时之笛》的题
npm run admin -- q add --game oot --set oot --q "林克的爱马叫什么？" --opt 艾波娜 --opt 玛珑 --opt 加农的黑马 --evil 3
```

注意 `npm run admin` 后面要先写 `--`，参数才会传给子系统。也可以直接运行 `node --no-warnings admin/cli.mjs <命令>`。

---

## 日常更新流程

```
修改数据（网页版 / 命令行）
   │  每次写入：先整体校验 → 不通过就什么都不写
   │           通过 → 备份将被改动的文件 → 写入 → 重新生成 docs/素材归类.md
   ▼
检查（网页「检查与打包」或 npm run admin -- check）
   ▼
打包（网页「打包小工具 zip」或 npm run admin -- pack）
   │  = npm run pack:minitool：校验 → 构建 H5 → 容器规范检查 → release/hyrule-quiz-minitool.zip
   ▼
验证：创服平台模拟器 → 安卓扫码 → iOS 扫码
   ▼
上传新 zip
```

改了数据但没有重新打包，小工具里看到的还是旧内容。小工具是离线包，**内容只能随新版本 zip 更新**。

### 例：把一批新题加进题库

1. 在表格软件里按 [CSV 格式](数据格式与校验规则.md#csv-导入格式) 整理题目，另存为 UTF-8 CSV；
2. 网页版「题目 → 导入…」选择文件，点「预检」看报告，没有错误再点「导入」；
   命令行：`npm run admin -- q import 新题.csv --dry-run`，确认后去掉 `--dry-run`；
3. 「检查与打包」→ 打包 → 按顺序验证。

### 例：给某部作品加一个角色头像

1. 准备一张角色图：白底图（例如 ComfyUI 生成的）或透明 PNG 都可以；
2. 网页版「作品角色 → 新增角色」，填 id、中文名、作品，拖入图片，处理方式选「自动」；
   命令行：`npm run admin -- cast add impa_eow --game eow --name 英帕 --image 英帕.png`；
3. 系统会抠图 / 缩放到 256×256 透明 PNG 并压缩，写进 `src/static/chars/cast/`。

---

## 安全

- 网页服务**只监听本机** `127.0.0.1`，局域网里的其他电脑访问不到；
- 每次启动生成一个随机口令，放在网址的 `#token=` 后面；接口请求必须带上它，其他网站的页面即使知道端口也调用不了；
- 只认 `127.0.0.1` / `localhost` 这两个主机名（防 DNS 重绑定）；
- 上传的 SVG 会检查脚本、事件属性、外部链接；图片只接受 PNG / JPG / WebP / GIF。

不要把这个服务暴露到公网，也不要用端口转发把它分享出去：它可以改写项目源码、运行打包命令。

## 备份与撤销

每次写入前，会被改动的文件都会先复制到 `zelda-quiz/.admin/backups/<时间编号>/`，保留最近 50 次。网页「修改记录」或 `npm run admin -- backup list` 可以看到，任意一次都能「撤销」回那次修改之前（撤销本身也会备份）。`.admin/` 已加入 `.gitignore`。

## 文件一览

```
zelda-quiz/
├── admin/
│   ├── cli.mjs            命令行入口
│   ├── server.mjs         网页版服务端（Node 内置 http，无依赖）
│   ├── config.json        可选配置（端口、Python 路径），不提交
│   ├── core/
│   │   ├── files.mjs      数据区块读写、原子写入、备份、版本号
│   │   ├── model.mjs      数据模型、写回格式、校验规则
│   │   ├── ops.mjs        所有业务操作（CLI 和网页都只调这里）
│   │   ├── images.mjs     图片识别、PNG 尺寸、SVG 检查、调用 Python
│   │   ├── csv.mjs        CSV 导入导出
│   │   └── config.mjs     读取 config.json
│   ├── py/fit.py          图片缩放 / 抠图（Pillow）
│   └── web/               网页前端（index.html、app.js、style.css，无构建步骤）
├── .admin/backups/        自动备份（不提交）
└── docs/admin/            本文档
```

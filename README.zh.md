> 中文翻译，原文：[README.md](README.md)。两者不一致时以原文为准。

<img src="https://user-images.githubusercontent.com/12534576/192582340-4c9e4401-1fe6-4dbb-95bb-fdbba5493f61.png"/>

![GitHub](https://img.shields.io/github/license/heartexlabs/label-studio?logo=heartex) ![label-studio:build](https://github.com/HumanSignal/label-studio/workflows/label-studio:build/badge.svg) ![GitHub release](https://img.shields.io/github/v/release/heartexlabs/label-studio?include_prereleases)

[官网](https://labelstud.io/) • [文档](https://labelstud.io/guide/) • [加入 Slack 社区 <img src="https://app.heartex.ai/docs/images/slack-mini.png" width="18px"/>](https://slack.labelstud.io/?source=github-1)


## 什么是 Label Studio

<!-- <a href="https://labelstud.io/blog/release-130.html"><img src="https://github.com/HumanSignal/label-studio/raw/master/docs/themes/htx/source/images/release-130/LS-Hits-v1.3.png" align="right" /></a> -->

Label Studio 是一款开源的数据标注工具。它支持通过简单直观的界面标注音频、文本、图像、视频和时间序列等数据类型，并可导出为多种模型格式。你可以用它准备原始数据，或改进已有的训练数据，以获得更准确的机器学习模型。

- [试用 Label Studio](#试用-label-studio)
- [Label Studio 能为你带来什么](#label-studio-能为你带来什么)
- [内置的数据标注模板](#内置的数据标注模板)
- [为 Label Studio 配置机器学习模型](#为-label-studio-配置机器学习模型)
- [将 Label Studio 集成到现有工具中](#将-label-studio-集成到现有工具中)

![Label Studio 标注不同类型数据的 GIF](/images/annotation_examples.gif)

有自定义数据集？你可以按需定制 Label Studio。阅读[入门博客](https://towardsdatascience.com/introducing-label-studio-a-swiss-army-knife-of-data-labeling-140c1be92881)了解更多。

## 试用 Label Studio

在本地安装 Label Studio，或将其部署到云实例。[也可以注册我们的 Starter Cloud 版本免费试用！](https://humansignal.com/platform/starter-cloud/) 各版本的功能差异见[这里](https://labelstud.io/guide/label_studio_compare)。

- [使用 Docker 本地安装](#使用-docker-本地安装)
- [使用 Docker Compose 运行](#使用-docker-compose-运行)
- [使用 pip 本地安装](#使用-pip-本地安装)
- [使用 poetry 本地安装](#使用-poetry-本地安装)
- [使用 Anaconda 本地安装](#使用-anaconda-本地安装)
- [本地开发安装](#本地开发安装)
- [部署到云实例](#部署到云实例)

### 使用 Docker 本地安装
官方 Label Studio Docker 镜像在[这里](https://hub.docker.com/r/heartexlabs/label-studio)，可通过 `docker pull` 下载。
在 Docker 容器中运行 Label Studio，然后访问 `http://localhost:8080`。


```bash
docker pull heartexlabs/label-studio:latest
docker run -it -p 8080:8080 -v $(pwd)/mydata:/label-studio/data heartexlabs/label-studio:latest
```
生成的全部资产（包括 SQLite3 数据库文件 `label_studio.sqlite3` 和上传的文件）都在 `./mydata` 目录中。

#### 覆盖默认 Docker 启动命令
在命令后追加新参数即可覆盖默认启动命令：
```bash
docker run -it -p 8080:8080 -v $(pwd)/mydata:/label-studio/data heartexlabs/label-studio:latest label-studio --log-level DEBUG
```

#### 使用 Docker 本地构建镜像
如需在本地构建镜像，执行：
```bash
docker build -t heartexlabs/label-studio:latest .
```

### 使用 Docker Compose 运行
Docker Compose 脚本提供了一套接近生产可用的栈，包含以下组件：

- Label Studio
- [Nginx](https://www.nginx.com/) - 代理 Web 服务器，用于加载各种静态数据，包括上传的音频、图片等
- [PostgreSQL](https://www.postgresql.org/) - 生产级数据库，替代性能较弱的 SQLite3

执行以下命令，即可从 `http://localhost` 开始使用：
```bash
docker-compose up
```

### 使用 Docker Compose 搭配 MinIO 运行
你也可以额外启动一个 MinIO 服务器作为本地 S3 存储。这在你需要于本地测试 S3 存储行为时特别有用。按这种方式启动 Label Studio，需要执行以下命令：
````bash
# 在 Linux 上，如果不是 docker 组成员，请加 sudo
docker compose -f docker-compose.yml -f docker-compose.minio.yml up -d
````
如果没有固定 IP 地址，需要在 hosts 文件中添加一条记录，以便 Label Studio 和浏览器都能访问 MinIO 服务器。详细说明请参考[数据存储指南](docs/source/guide/storedata.md)。


### 使用 pip 本地安装

```bash
# Requires Python >=3.10
pip install label-studio

# Start the server at http://localhost:8080
label-studio
```

### 使用 poetry 本地安装

```bash
### install poetry
pip install poetry

### set poetry environment
poetry new my-label-studio
cd my-label-studio
poetry add label-studio

### activate poetry environment
poetry shell

### Start the server at http://localhost:8080
label-studio
```

### 使用 Anaconda 本地安装

```bash
conda create --name label-studio
conda activate label-studio
conda install psycopg2
pip install label-studio
```

### 本地开发安装

无需从 PyPI 安装包，即可在本地运行最新版 Label Studio。

```bash
# Install all package dependencies
pip install poetry
poetry install
# Run database migrations
python label_studio/manage.py migrate
python label_studio/manage.py collectstatic
# Start the server in development mode at http://localhost:8080
python label_studio/manage.py runserver
```

### 部署到云实例

你可以在 Heroku、Microsoft Azure 或 Google Cloud Platform 上一键部署 Label Studio：

<a href="https://www.heroku.com/deploy?template=https://github.com/HumanSignal/label-studio/tree/heroku-persistent-pg"><img src="https://www.herokucdn.com/deploy/button.svg" alt="Deploy" height="30px"></a>
[<img src="https://aka.ms/deploytoazurebutton" height="30px">](https://portal.azure.com/#create/Microsoft.Template/uri/https%3A%2F%2Fraw.githubusercontent.com%2Fhumansignal%2Flabel-studio%2Fdevelop%2Fazuredeploy.json)
[<img src="https://deploy.cloud.run/button.svg" height="30px">](https://deploy.cloud.run)


#### 应用前端改动

关于更新前端的信息，参见 [label-studio/web/README.md](https://github.com/HumanSignal/label-studio/blob/develop/web/README.md#installation-instructions)。


#### 在 Windows 上安装依赖
在 Windows 上运行 Label Studio 时，请从 [Gohlke builds](https://www.lfd.uci.edu/~gohlke/pythonlibs) 下载并安装以下 wheel 包，以确保使用与 Python 版本匹配的包：
- [lxml](https://www.lfd.uci.edu/~gohlke/pythonlibs/#lxml)

```bash
# Upgrade pip 
pip install -U pip

# If you're running Win64 with Python 3.8, install the packages downloaded from Gohlke:
pip install lxml‑4.5.0‑cp38‑cp38‑win_amd64.whl

# Install label studio
pip install label-studio
```

### 运行测试套件
为本地安装补充测试依赖：

```bash
poetry install --with test
```

也可以在已安装测试依赖的 Docker 容器中运行单元测试：


```bash
make build-testing-image
make docker-testing-shell
```

无论采用哪种方式，运行单元测试的命令都是：

```bash
cd label_studio

# sqlite3
DJANGO_DB=sqlite DJANGO_SETTINGS_MODULE=core.settings.label_studio pytest -vv

# postgres (assumes default postgres user,db,pass. Will not work in Docker
# testing container without additional configuration)
DJANGO_DB=default DJANGO_SETTINGS_MODULE=core.settings.label_studio pytest -vv
```
 
## Label Studio 能为你带来什么

https://github.com/user-attachments/assets/525ad5ff-6904-4398-b507-7e8954268d69

- **多用户标注**：支持注册和登录，创建的标注会关联到你的账号。
- **多项目管理**：在一个实例中处理所有数据集。
- **精简的设计**：帮助你专注于任务本身，而不是如何使用软件。
- **可配置的标注格式**：可自定义可视化界面，满足特定的标注需求。
- **支持多种数据类型**：包括图像、音频、文本、HTML、时间序列和视频。
- **从文件或云存储导入**：支持 Amazon AWS S3、Google Cloud Storage，以及 JSON、CSV、TSV、RAR 和 ZIP 压缩包。
- **集成机器学习模型**：可视化并对比不同模型的预测结果，并执行预标注。
- **嵌入数据流水线**：REST API 便于将 Label Studio 接入你的数据处理流程。

## 内置的数据标注模板

Label Studio 内置了多种模板，帮助你标注数据；你也可以使用专门的配置语言创建自己的模板。最常见的标注模板和使用场景包括：

<img src="/images/template-types.png" />

## 为 Label Studio 配置机器学习模型

使用 Label Studio Machine Learning SDK 接入你常用的机器学习模型，步骤如下：

1. 启动你自己的机器学习后端服务器，详细说明见[这里](https://github.com/HumanSignal/label-studio-ml-backend)。
2. 在项目设置的模型页面中，将 Label Studio 连接到该服务器。

这样可以实现：

- 使用模型预测结果对数据进行**预标注**。
- 在产生新标注的同时进行**在线学习**，重新训练模型。
- 通过只标注数据中最复杂的样本进行**主动学习**。

## 将 Label Studio 集成到现有工具中

你可以把 Label Studio 作为机器学习工作流中的独立组件使用，也可以将其前端或后端集成到现有工具中。

## 生态

| 项目 | 说明 |
|-|-|
| label-studio | 服务端，以 pip 包形式发布 |
| [前端库](web/libs/editor/) | Label Studio 前端库，使用 React 构建 UI，使用 mobx-state-tree 管理状态。 |
| [Data Manager 库](web/libs/datamanager/) | Data Manager 库，即数据探索工具。 |
| [label-studio-converter](https://github.com/HumanSignal/label-studio-sdk/tree/master/src/label_studio_sdk/converter) | 将标注编码为你常用机器学习库的格式 |
| [label-studio-transformers](https://github.com/HumanSignal/label-studio-transformers) | 已接入并配置好、可与 Label Studio 配合使用的 Transformers 库 |

## 引用

在文章的 **References** 部分引用 Label Studio：

```tex
@misc{Label Studio,
  title={{Label Studio}: Data labeling software},
  url={https://github.com/HumanSignal/label-studio},
  note={Open source software available from https://github.com/HumanSignal/label-studio},
  author={
    Maxim Tkachenko and
    Mikhail Malyuk and
    Andrey Holmanyuk and
    Nikolai Liubimov},
  year={2020-2026},
}
```

## 许可证

本软件基于 [Apache 2.0 LICENSE](/LICENSE) 授权 © [Heartex](https://www.heartex.com/). 2020-2026

<img src="https://user-images.githubusercontent.com/12534576/192582529-cf628f58-abc5-479b-a0d4-8a3542a4b35e.png" title="Hey everyone!" width="180" />

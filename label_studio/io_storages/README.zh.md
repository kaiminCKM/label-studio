> 中文翻译，原文：[label_studio/io_storages/README.md](README.md)。两者不一致时以原文为准。

# 云存储

云存储用于在 Label Studio 中导入任务和导出标注。云存储分为两种基本类型：

1. 导入存储（Import Storages，又称源云存储）
2. 导出存储（Export Storages，又称目标云存储）

此外，Label Studio 还有持久化存储（Persistent Storage），用于存放 LS 的存储导出文件、用户头像和 UI 上传文件。不要混淆 `Cloud Storages` 与 `Persistent Storage`，它们的代码库和职责完全不同。Cloud Storages 实现在 `io_storages` 中；Persistent Storage 使用 django-storages，通过 Django 设置的环境变量安装配置（见 `base.py`）。

注意：Dataset Storages 只在企业版代码库中实现，已**废弃且不再使用**。

## 基本层级

本节以 GCS 存储为例，其他存储的逻辑相同。

### 导入存储

该存储类型用于将任务从云存储导入 Label Studio。下图为 Google Cloud Storage（GCS）示意，其他存储实现方式相同：

```mermaid
    graph TD;
    
    Storage-->ImportStorage;
    
    ProjectStorageMixin-->GCSImportStorage;
    ImportStorage-->GCSImportStorageBase;

    GCSImportStorageBase-->GCSImportStorage; 

    GCSImportStorageLink-->ImportStorageLink

    subgraph Google Cloud Storage
        GCSImportStorage;
        GCSImportStorageBase;
    end
```

- **Storage**（`label_studio/io_storages/base_models.py`）：所有存储的抽象基类。从 `StorageInfo` 继承状态/进度。定义 `validate_connection()` 契约和通用元数据字段。

- **ImportStorage**（`label_studio/io_storages/base_models.py`）：源存储的抽象基类。定义同步和代理所需的核心契约：
  - `iter_objects()`、`iter_keys()` 用于枚举对象
  - `get_unified_metadata(obj)` 用于归一化各提供方的元数据
  - `get_data(key)` 生成用于创建任务的 `StorageObject`
  - `generate_http_url(url)` 将提供方 URL 解析为 HTTP URL（预签名或直连）
  - `resolve_uri(...)` 与 `can_resolve_url(...)`，供 Storage Proxy 使用
  - `scan_and_create_links()` 为任务创建 `ImportStorageLink`

- **ImportStorageLink**（`label_studio/io_storages/base_models.py`）：为每个导入对象按任务创建的关联模型。字段：`task`（1:1）、`key`（外部 key）、`row_group`/`row_index`（parquet/JSONL 索引）、`object_exists`、时间戳。辅助方法：`n_tasks_linked(key, storage)` 和 `create(task, key, storage, row_index=None, row_group=None)`。

- **ProjectStorageMixin**（`label_studio/io_storages/base_models.py`）：增加 `project` 外键与权限检查，供项目级存储使用（如 `GCSImportStorage`）。

- **GCSImportStorageBase**（`label_studio/io_storages/gcs/models.py`）：GCS 专用的导入基类。设置 `url_scheme='gs'`，实现列举（`iter_objects/iter_keys`）、数据读取（`get_data`）、URL 生成（`generate_http_url`）、URL 解析检查及元数据辅助方法。项目导入和企业版数据集都会复用。

- **GCSImportStorage**（`label_studio/io_storages/gcs/models.py`）：项目级的具体 GCS 导入存储，组合了 `ProjectStorageMixin` + `GCSImportStorageBase`。

- **GCSImportStorageLink**（`label_studio/io_storages/gcs/models.py`）：特定提供方的 `ImportStorageLink`，通过 `storage` 外键指向 `GCSImportStorage`。同步时创建，用于关联任务与原始 GCS 对象 key。

### 导出存储

该存储类型用于将任务或标注从 Label Studio 导出到云存储。

```mermaid
    graph TD;

    Storage-->ExportStorage;

    ProjectStorageMixin-->ExportStorage;
    ExportStorage-->GCSExportStorage;
    GCSStorageMixin-->GCSExportStorage;

    ExportStorageLink-->GCSExportStorageLink;
```

- **ExportStorage**（`label_studio/io_storages/base_models.py`）：目标存储的抽象基类，项目级，负责编排导出任务与进度。关键方法：
  - `save_annotation(annotation)` 特定提供方的写入
  - `save_annotations(queryset)`、`save_all_annotations()`、`save_only_new_annotations()` 辅助方法
  - `sync(save_only_new_annotations=False)` 通过 RQ 在后台导出

- **GCSExportStorage**（`label_studio/io_storages/gcs/models.py`）：GCS 的具体目标存储。通过 `_get_serialized_data(...)` 序列化数据，通过 `GCSExportStorageLink.get_key(...)` 计算 key，上传到 GCS；配置后可在标注保存时自动导出。

- **ExportStorageLink**（`label_studio/io_storages/base_models.py`）：连接导出对象与 `Annotation` 的基础关联模型。提供 `get_key(annotation)` 逻辑（基于 task 或通过功能开关基于 annotation）以及 `create(...)` 辅助方法。

- **GCSExportStorageLink**（`label_studio/io_storages/gcs/models.py`）：特定提供方的关联模型，持有指向 `GCSExportStorage` 的外键。

## validate_connection() 如何工作

在 try/except 中执行：
1. 获取 client
2. 获取 bucket
3. 仅源存储：从指定 prefix 获取任意文件
4. 目标存储：不需要检查 prefix，因为写入标注时会自动创建

目标存储使用相同的 validate_connection() 函数，但不检查 prefix。


## 存储关键点

### 1. **主要方法**
- **导入存储**：`iter_objects()`、`get_data()`
- **导出存储**：`save_annotation()`、`save_annotations()`

### 2. **自动与手动运行**
- **导入存储**：需要通过 API 或 UI 手动同步
- **导出存储**：通过 API/UI 手动同步 | 通过 API/UI 手动同步，并在标注提交或更新时通过 Django signals 自动同步

### 3. **连接校验差异**
- **导入存储**：在 `validate_connection()` 中必须校验 prefix 下存在文件
- **导出存储**：只校验 bucket 可访问，不校验 prefix（prefix 会自动创建）

### 4. **数据序列化**
导出存储使用 `_get_serialized_data()`，根据功能开关返回不同格式：
- **默认**：仅标注数据（向后兼容）
- **启用 `fflag_feat_optic_650_target_storage_task_format_long` 或 `FUTURE_SAVE_TASK_TO_STORAGE` 时**：输出完整 task + annotations 数据，而不是每个文件只输出一条标注。

### 5. **内置多线程**
- 导出存储继承的 `save_annotations()` 内置并行处理
- 使用 ThreadPoolExecutor，可配置 `max_workers`（默认：`min(8, cpu_count * 4)`）
- 包含进度跟踪和自动分批处理

### 6. **存储关联与 key 生成**
- **导入关联**：使用自定义 key 跟踪任务导入
- **导出关联**：根据功能开关跟踪标注导出所用的 key：
  - 默认：`annotation.id`
  - 启用功能开关：`task.id` + 可选 `.json` 后缀

### 7. **可选的删除支持**
- 导出存储可实现 `delete_annotation()`
- 由 `can_delete_objects` 字段控制
- 从 Label Studio 删除标注时会自动调用


## StorageInfo 状态及处理方式

存储（导入与导出）有不同的同步状态（见 `class StorageInfo.Status`）：

1. Initialized：存储已添加，但从未同步；足以开始 URI 链接解析
2. Queued：同步任务已入队，但尚未开始
3. In progress：同步任务运行中
4. Failed：同步任务停止，发生了一些错误
5. Completed：同步任务成功完成

```mermaid
    graph TD;

    Initialized-->Queued;
    Queued-->InProgress;
    InProgress-->Failed;
    InProgress-->Completed; 
```

此外，**StorageInfo** 类还包含会在存储界面中展示的计数器和调试信息：

* last_sync - 最近一次成功同步的时间
* last_sync_count - 成功同步的对象数量
* last_sync_job - rqworker 任务 ID
* status - 取值为 StorageInfo.Status.choices 的字符串
* traceback - 最近一次错误的堆栈
* meta - 包含更多信息的字典，其中包括：
  - tasks_existed - 项目中已存在、将不会被同步的任务
  - time_last_ping - 同步过程可能很长，但应每 10 秒（`settings.STORAGE_IN_PROGRESS_TIMER`）更新一次 time_last_ping。Storage API 获取存储时会检查 time_last_ping，若长时间没有更新则把同步标记为失败（见“预期与非预期的同步终止”一节）。

### 预期与非预期的同步终止

为保持代码兼容，所有这些状态在开源版和企业版中都存在。状态处理可能很棘手，尤其在同步过程意外终止时。典型情况包括：

1. 抛出异常，属于软终止，此时同步任务状态为 `Failed`。
2. 发生 OOM 错误 => RQ worker 任务被杀死 => `storage_background_failure` 未被调用。
3. RQ worker 被重新部署 => `storage_background_failure` 未被调用。
4. RQ worker 被手动杀死 => `storage_background_failure` 未被调用。
5. 任务从 RQ 队列移除 => 不算是失败，但需要以某种方式更新存储状态。

为正确处理这些情况，在获取 Storage List API 时必须在 ensure_storage_status 中检查上述所有条件。

## 存储代理 API

Storage Proxy API 是处理云存储（S3、GCS、Azure 等）中文件访问的关键组件，主要有两个用途：

1. **安全与访问控制**：充当访问云存储资源的安全网关，执行 Label Studio 的权限模型，避免把云凭据直接暴露给客户端。

2. **灵活的内容投递**：根据存储配置支持两种运行模式：
   - **重定向模式**（`presign=True`）：生成带临时访问权限的预签名 URL，并将客户端重定向过去。内容直接从存储流向客户端，效率高。
   - **代理模式**（`presign=False`）：通过 Label Studio 服务器流式转发内容。安全性更高，适用于存储提供方不支持预签名 URL，或管理员需要更严格访问控制的场景。

### 工作流程

1. 当任务中包含云存储 URI 引用（例如 `s3://bucket/file.jpg`）时，会被转换为代理 URL（`/tasks/{task_id}/resolve/?fileuri=base64encodeduri`）。

2. 客户端请求该 URL 时，Proxy API 会：
   - 解码 URI 并定位对应的存储连接
   - 校验用户对任务/项目的权限
   - 根据存储的 `presign` 设置，重定向到预签名 URL，或直接流式返回内容

3. API 通过专用端点同时处理任务级和项目级资源：
   - `/tasks/<task_id>/resolve/` - 解析任务中引用的文件
   - `/projects/<project_id>/resolve/` - 解析项目级资源

这一架构在保证云存储资源访问安全可控的同时，保留了对不同部署场景和安全需求的灵活性。

### 委托给 Streamer 的存储类型

该能力对应 PLT-1188。

对于 `STREAMER_DELEGATED_STORAGE_TYPES` 中列出的存储类型（目前是 `s3`、`s3s`），在**代理模式**下 Django 不自行流式传输字节。`ResolveStorageUriAPIMixin.delegate_to_streamer`（`io_storages/proxy_api.py`）会返回包含 `(storage_type, storage_id, bucket, key, content_type)` 的 JSON 负载；随后由 Go 的 `streamer` 服务（见 [`services/streamer/README.md`](../../../streamer/README.md) 与 `services/streamer/internal/storageproxy/`）从 Postgres 加载凭据并直接从 S3 流式传输对象，同时遵循客户端的 `Range` 请求头。streamer 使用 `X-Streamer-Secret = sha256(SECRET_KEY).hexdigest()` 向 Django 认证，由 `htx.middleware.StreamerSecretMiddleware` 校验。

对于其他存储类型，或 `presign=True` 时，streamer 会原样转发 Django 的响应——与引入 streamer 之前的行为一致。

要新增委托的存储类型，需要**同时在两处**注册：
- `services/lso/label_studio/io_storages/proxy_api.py` 中的 `STREAMER_DELEGATED_STORAGE_TYPES`
- `services/streamer/internal/storageproxy/storages/storages.go` 中的 `providers` 映射

两处不一致时，streamer 会返回 `500` "unknown storage_type"。

### 代理模式优化*

代理模式通过多种机制进行了优化，以提升性能、可靠性和资源利用率：

* *Range 请求头处理*

`override_range_header` 函数会处理并智能修改 Range 头，以限制流的大小：

- 强制执行 range 请求的最大大小（由 `RESOLVER_PROXY_MAX_RANGE_SIZE` 控制）
- 将无界 range 请求（`bytes=123456-`）转换为有界请求
- 处理各种 range 请求格式，包括请求头探测（`bytes=0-`）
- 通过分块传输大文件，避免 worker 被耗尽

* *限时流式传输*

`time_limited_chunker` 生成器提供带超时保护的受控流式传输：

- 超过可配置的超时时间（`RESOLVER_PROXY_TIMEOUT`）后停止产出 chunk
- 使用缓冲区大小的 chunk（`RESOLVER_PROXY_BUFFER_SIZE`）以保持内存效率
- 统计流式传输性能，并在超时时上报，作为 debug 信息输出
- 正确关闭流，防止资源泄漏

* *响应头管理*

`prepare_headers` 函数管理 HTTP 响应头，优化客户端处理：

- 转发存储提供方的重要响应头（Content-Length、Content-Range、Last-Modified）
- 通过 Accept-Ranges 头启用 range 请求
- 使用可配置的 TTL（`RESOLVER_PROXY_CACHE_TIMEOUT`）实现缓存控制
- 基于用户权限生成 ETag，权限变更时使缓存失效

### *环境变量*

Storage Proxy API 的行为可通过以下环境变量配置。前四个属于 **Django 侧**；后六个属于 **streamer 侧**（仅在 Go `streamer` 服务位于 resolve 端点之前时生效——见[委托给 Streamer 的存储类型](#委托给-streamer-的存储类型)）。

| 变量 | 说明 | 默认值 |
|----------|-------------|---------|
| `RESOLVER_PROXY_BUFFER_SIZE` | 流式传输时每个 chunk 的字节数（Django） | 64*1024 |
| `RESOLVER_PROXY_TIMEOUT` | 流式连接最长保持打开的秒数（Django） | 10 |
| `RESOLVER_PROXY_MAX_RANGE_SIZE` | 单个 range 请求的最大字节数（Django） | 7*1024*1024 |
| `RESOLVER_PROXY_CACHE_TIMEOUT` | 代理响应的缓存 TTL 秒数（Django） | 3600 |
| `STORAGE_BUFFER_SIZE` | streamer 从 S3 读取时使用的读缓冲字节数 | 524288 |
| `STORAGE_STREAM_TIMEOUT` | 单次 streamer→S3 对象流最长保持打开的时长 | 300s |
| `DJANGO_INTERNAL_DEADLINE` | streamer → Django 所有委托尝试的总截止时长 | 30s |
| `DJANGO_INTERNAL_RETRY_MAX` | 委托期间瞬时 5xx / 超时失败的最大重试次数 | 3 |
| `DJANGO_INTERNAL_INITIAL_TIMEOUT` | 首次委托尝试的超时时间；每次重试翻倍 | 1s |
| `AWS_EXTERNAL_STORAGE_ROLE_ARN` | streamer 在代入 LSE `s3s` 存储的 `role_arn`（跨账号）之前代入的桥接角色。未配置 LSE IAM-role 存储时为空。 | empty |

这些优化确保 Proxy API 在应对大文件或大量并发请求时，仍能保持响应迅速、资源高效。

## 多存储与 URL 解析

有些场景下，一个项目可以/必须使用多个存储，这容易让人困惑某个时刻到底用哪个存储。下面列出常见情况及如何正确配置多存储。

### 情况 1 - 任务引用其他 bucket
* bucket-A 存放 JSON 任务
* bucket-B 存放图片/文本/其他数据
* 从 bucket-A 同步的任务引用了 bucket-B 中的数据

##### 如何配置
* 为 bucket-A 添加存储 1
* 为 bucket-B 添加存储 2（凭据可以与 bucket-A 相同或不同）
* 同步存储 1
* 所有对 bucket-B 数据的引用都会自动使用存储 2 解析

### 情况 2 - 使用不同凭据的 bucket
* bucket-A 通过凭据 1 访问
* bucket-B 通过凭据 2 访问

##### 如何配置
* 为 bucket-A 添加存储 1，使用凭据 1
* 为 bucket-B 添加存储 2，使用凭据 2
* 同步两个存储
* 解析 URL 或生成预签名 URL 时会使用对应的存储

> 中文翻译，原文：[label_studio/data_import/README.md](README.md)。两者不一致时以原文为准。

# 数据导入
数据导入应用包含模型和 API，用于支撑 Data Manager 中的导入页面以及项目创建时的导入流程。


### 异步导入

```mermaid
flowchart TD
    A[HTTP api_project_import] --> B[async import]
    A --> C[sync_import]
    B --> D[store uploaded files]
    D --> E[run background job]
    E --> F[parse uploaded files]
    F --> G[validate tasks]
    G --> H[store tasks info, make job as completed]
    C --> I[store uploaded files]
    I --> J[parse uploaded files]
    J --> K[validate tasks]
    K --> L[return tasks info in http response]
```

> 中文翻译，原文：[web/libs/datamanager/README.md](README.md)。两者不一致时以原文为准。

# Data Manager

LabelStudio DataManager 是 Label Studio 生态中的重要组件，用于高效管理和浏览已标注数据。它提供组织、筛选和浏览数据集的高级能力。


### 功能

DataManager 的主要功能包括：

- 网格视图与列表视图：方便探索数据集。
- 可自定义的数据展示：按需调整数据的可见性与呈现方式。
- 高级数据筛选：用过滤器切分数据集，精准探索。
- 与 Label Studio Frontend 集成：保证与 Label Studio Frontend 协同工作。

### 环境配置：
#### DataManager 的自定义配置：
- 如需专门定制 DataManager 的配置，请按以下步骤操作：
  - 复制 DataManager 目录下的 `.env.example` 文件，并将副本重命名为 `.env`。
  - 在新的 `.env` 文件中按需修改。需要重点关注的配置项：
    - `NX_API_GATEWAY`：设为你的 API 根地址，例如 `https://localhost:8080/api/dm`。
    - `LS_ACCESS_TOKEN`：Label Studio 的访问令牌，可在 Label Studio 账号页面获取。
- 这样可为 DataManager 提供独立于 `.env.local` 默认设置的自定义配置。


### 使用说明
DataManager 提供了用于运行和测试的脚本：

_重要提示：这些脚本必须在 web 目录或其子目录中执行。脚本依赖 web 目录结构和依赖项组织方式，必须在正确的目录下才能正常工作。_

- **`bun run dm:watch`：持续构建 DataManager。**
    - 这个脚本对开发至关重要。它持续构建 DataManager，让你在 Label Studio 环境中实时看到改动效果。
- **`bun run dm:unit`：运行 DataManager 单元测试。**
    - 对维护代码质量和可靠性至关重要，在协作开发环境中尤其重要。

#### 事件

DataManager 与 Label Studio 紧密集成，处理多种事件：

```js
dm.on('submitAnnotation', () => /* handle the submit process */)
```

#### API 端点

DataManager 通过端点访问后端。每个端点会被转换为一个具名方法，DM 在内部调用。完整的方法列表见[这里](#底层实现)。

每个端点可以是字符串或对象。

API 端点路径支持 `:[parameter-name]` 写法，例如 `/tabs/:tabID/tasks`。声明的参数是必填的：如果 API 调用中缺少该参数，DM 会抛出异常。

```js
// In this case DM will assume that api.columns() is a get request
apiEndpoints: {
  columns: "/api/columns",
}
```



**GET** 以外的请求使用对象写法：

```javascript
// If you want to specify a method, use object instead
apiEndpoints: {
  updateTab: {
    path: "/api/tabs/:id",
    method: "post"
  }
}
```

###### 响应转换

```javascript
// In case you already have the api but the response doesn't fit the format expected by DM
// you can convert the response on the fly
apiEndpoints: {
  tabs: {
    path: "/api/tabs",
    convert: (response) => {
      /* do whatever you need with the response */
      /* then return the modified object */
      return response
    }
  }
}
```

###### 请求 Mock

DataManager 支持请求 mock，便于开发调试。

```javascript
apiEndpoints: {
  columns: {
    path: "/api/columns",
    mock: (url, requestParams, request) => {
      // here you can process the request and return the response
      // execution of this method can be disabled by using `apiMockDisabled: true`
    }
  }
}
```


### 底层实现

- [后端 API][api_docs]
- [架构][dm_architecture]

<img src="https://github.com/HumanSignal/label-studio/blob/develop/images/opossum_looking.png?raw=true" title="Hey everyone!" height="140" width="140" />

[api_docs]: ../../../../../web/libs/datamanager/docs/api_reference.md
[dm_architecture]: ../../../../../web/libs/datamanager/docs/dm_architecture_diagram.pdf

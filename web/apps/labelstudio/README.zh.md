> 中文翻译，原文：[web/apps/labelstudio/README.md](README.md)。两者不一致时以原文为准。

# Label Studio App

Label Studio App 是 Label Studio 前端的基石，是整个前端开发的核心 React 应用。在这个应用中，开发者可以自由创建新页面，并决定各库在 Label Studio 环境中的使用方式。它是纯前端模块，专注于打造和打磨 Label Studio 的用户界面与用户体验。

### 使用说明

_重要提示：这些脚本必须在 web 目录或其子目录中执行。脚本依赖 web 目录结构和依赖项组织方式，必须在正确的目录下才能正常工作。_

- **`bun run ls:watch`：持续构建 LSF**
    - 每次改动时自动构建 Label Studio，提供实时的开发体验。
- **`bun run ls:e2e`：运行 LS 端到端（e2e）测试**
    - 执行完整的端到端测试，模拟用户从头到尾的交互，确保前端整体功能与完整性。
- **`bun run ls:unit`：运行 LS 单元测试**
    - 对单个组件运行测试，保障高质量与高可靠性，对协作开发尤为重要。

### 创建页面

页面可以是 Django 模板，也可以是 React 组件。

#### Django

如果没有合适的 React 组件用于某个页面，可以将 Django 模板作为兜底方案。

用 Django 创建页面简单直接：在 `label_studio/` 目录下选择一个应用，添加 url，并用 HTML 模板创建视图。如果某个路由没有对应的 React 页面，React 应用会自动处理它。

#### React

**重要提示：** 你仍然需要在某个 Django 应用的 `urls.py` 中添加 url，否则后端会返回 404。加在哪个应用由你决定。

所有页面都位于 `frontend/src/pages` 下，并且是自托管的。也就是说，每个页面自行定义路由、标题、面包屑项和内容。

页面按页面集（page set）组织：`frontend/src/pages` 下的每个文件夹是一个页面集，可包含一个或多个页面。

添加新页面的步骤如下：

##### 选择已有页面集或新建一个

假设我们要从头创建页面集，需要先建目录：`frontend/src/pages/MyPageSet`

##### 在页面集目录下创建组件文件

React 组件就是普通函数，写下面这样即可：

```js
export const MyNewPage = () => <div>Page content</div>
```

这既是合法的组件，也是一个页面。

##### 设置标题和路由

通过给组件添加属性完成：

```js
MyNewPage.title = "Some title"
MyNewPage.path = "/my_page_path"
```

##### 创建页面集

如果是新建页面集，还多一步：在页面集根目录创建 `index.js`，路径为 `frontend/src/pages/MyPageSet/index.js`。

这是为了把页面集下的所有页面归组。文件内容为：

```js
export { MyNewPage } from './MyNewPage';
```

此时也可以为页面集设置布局包装器。这时文件内容会稍有不同：

```js
import { MyNewPage } from './MyNewPage';

export const MyLayout = (props) => {
  return (
    <div className="some-extra-class">
      {props.children}
    </div>
  )
}

MyLayout.title = "My Page Set";
MyLayout.path = "/some_root"
```

注意 `props` 参数和 `props.children`。这是 React 向组件传递内容的默认方式，你创建的每个组件都适用。这里的 `children` 就是当前路由下单个页面的内容。

布局也可以扩展 `title` 和 `path`。

请记住：如果在布局上设置了 `path`，该布局下的每个页面都会变成嵌套路由，并在布局路径后追加。也就是说，前面定义的页面完整路径会变成 `/some_root/my_page_path`。

##### 将页面集加入路由

最后一步是把页面集加入应用，在 `frontend/src/pages/index.js` 中完成：

```js
// First we need to import the page set we've created
import * as MyPageSet from './MyPageSet'
/* ...other imports might be here... */

export const Pages = {
  /* other pages here */,
  // Next goes our page set
  MyPageSet,
}
```

这样就完成了。现在可以在浏览器中打开 `/some_root/my_page_path` 查看效果。

### 页面与路由组件的属性

* `title` – 页面标题和面包屑。可以是字符串或函数
* `routes` – 嵌套路由列表
* `layout` – 包裹嵌套路径的布局组件
* `pages` – 页面集合
* `routes` – 原始路由集合
* `exact` – 为 true 时精确匹配路径，而不是子串匹配

<img src="https://github.com/HumanSignal/label-studio/blob/develop/images/opossum_looking.png?raw=true" title="Hey everyone!" height="140" width="140" />

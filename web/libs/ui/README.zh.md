> 中文翻译，原文：[web/libs/ui/README.md](README.md)。两者不一致时以原文为准。

# Spark：HumanSignal UI 库

基于 Tailwind 和 Shadcn。设计系统仍在建设中（WIP），目前请参考官方文档：

- [Tailwind](https://tailwindcss.com/docs/installation/using-vite)
- [Shadcn](https://ui.shadcn.com/docs/components/accordion)

## 运行单元测试

运行 `bun run test:unit:ui`，通过 [Bun](https://bun.sh/docs/test/writing) 执行单元测试。

## 运行 Storybook

运行 `bunx nx serve ui`，在 http://localhost:4400 启动 Storybook 开发服务器

## 贡献指南

*注意：* 本项目仍在建设中（WIP）

我们将遵循 monorepo 内 nx 工作流所包含的标准，所有开发都遵循 nx 生成器规定的相同模式。

### 创建组件

运行以下生成器创建新组件：

```shell
bunx nx generate @nx/react-component <Component> --project ui
# example. bunx nx generate @nx/react-component Button --project ui
```

它会自动生成如下脚手架：

`./src/lib/button/`
- `button.tsx`
- `button.module.css`
- `button.stories.tsx`
- `button.spec.tsx`

### 迁移已有组件

1. 对目标组件执行与创建组件相同的步骤，下面继续以 `Button` 为例。

2. 找出项目中所有需要替换的现有定义，取现有组件的整合版本，把当前的 CSS 与 TSX 放入上一步生成文件的对应位置。（注意：保留新的 CSS Module 样式 import，替换掉可能被一并复制过来的旧 import）

3. 移除所有 `bem.tsx` 导入。

4. 将使用的 BEM 组件替换为标准 JSX 标签。

5. 按照原先的 BEM 结构，从 CSS Module 样式对象中添加对应的 className。（注意：确保条件类/修饰符处理正确）

6. 将组件 stories 添加到生成的 `button.stories.tsx` 文件。

7. 将组件测试添加到生成的 `button.spec.tsx` 文件。

8. 在代码库中查找并替换为你的新 `Button` 组件 😎。

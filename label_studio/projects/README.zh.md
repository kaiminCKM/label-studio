> 中文翻译，原文：[label_studio/projects/README.md](README.md)。两者不一致时以原文为准。

# Projects
Projects 应用包含模型和 API，用于支撑项目列表、项目设置和标注流（Label stream）页面。


### 任务锁（Task locks）

 - 如果任务有锁，该任务会优先显示在标注流开头
 - 评估标注流时会考虑锁（规则为：annotation 数量 + lock 数量 >= overlap 的任务会被跳过）
 - 在标注流评估结束时、把任务展示给标注员之前加锁

#### 任务锁已知问题
如果任务已被加锁，随后 overlap 设置被调低，标注流可能表现不一致：已加锁的任务可能无法回到锁的持有者手中，或最终标注数量超过 overlap 设定值

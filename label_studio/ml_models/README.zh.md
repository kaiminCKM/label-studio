> 中文翻译，原文：[label_studio/ml_models/README.md](README.md)。两者不一致时以原文为准。

# ML Models

目前该功能仅在 [Label Studio Enterprise](https://github.com/HumanSignal/label-studio-enterprise) 中支持。

## ModelInterface

定义与 Label Studio 项目相关的 LLM 调用的输入输出“类型签名”。

## ModelVersion

定义 LLM 调用的“实现”，接收所需的用户输入。目前唯一实现的是带聊天提示词的第三方模型（如 OpenAI）。

## ModelRun

定义某个 ModelVersion 在项目选定任务集上的一次运行，并将该 ModelVersion 的输出作为预测结果添加到项目中。

# 图解

```mermaid
---
Django ER Diagram
---
erDiagram
ModelInterface {
    AutoField id
    CharField title
    TextField description
    ForeignKey created_by
    DateTimeField created_at
    DateTimeField updated_at
    ForeignKey organization
    JSONField input_fields
    JSONField output_classes
    ManyToManyField associated_projects
}
ThirdPartyModelVersion {
    AutoField id
    CharField title
    ForeignKey parent_model
    TextField prompt
    CharField provider
    CharField provider_model_id
    ForeignKey created_by
    DateTimeField created_at
    DateTimeField updated_at
    ForeignKey organization
}
ModelRun {
    AutoField id
    ForeignKey organization
    ForeignKey project
    ForeignKey model_version
    ForeignKey created_by
    CharField project_subset
    CharField status
    CharField job_id
    DateTimeField created_at
    DateTimeField triggered_at
    DateTimeField predictions_updated_at
    DateTimeField completed_at
}
ModelInterface }|--|| User : created_by
ModelInterface }|--|| Organization : organization
ModelInterface }|--|{ Project : associated_projects
ThirdPartyModelVersion }|--|| ModelInterface : parent_model
ThirdPartyModelVersion }|--|| User : created_by
ThirdPartyModelVersion }|--|| Organization : organization
ModelRun }|--|| Organization : organization
ModelRun }|--|| Project : project
ModelRun }|--|| ThirdPartyModelVersion : model_version
ModelRun }|--|| User : created_by
```


---
由以下命令生成：
```bash
pip install django-diagram
python -m django_diagram --settings=core.settings.label_studio --app=ml_models --output=ml_models/README.md
```

> 中文翻译，原文：[label_studio/ml_model_providers/README.md](README.md)。两者不一致时以原文为准。

# ML Model Providers

目前该功能仅在 [Label Studio Enterprise](https://github.com/HumanSignal/label-studio-enterprise) 中支持。

## ModelProviderConnection

保存 LLM 提供方的 API key，可归属于某个用户或某个组织。


# 图解

```mermaid
---
Django ER Diagram
---
erDiagram
ModelProviderConnection {
    AutoField id
    CharField provider
    TextField api_key
    CharField scope
    ForeignKey organization
    ForeignKey created_by
    DateTimeField created_at
    DateTimeField updated_at
}
ModelProviderConnection }|--|| Organization : organization
ModelProviderConnection }|--|| User : created_by
```


---
由以下命令生成：
```bash
pip install django-diagram
python -m django_diagram --settings=core.settings.label_studio --app=ml_models --output=ml_models/README.md
```

> 中文翻译，原文：[label_studio/fsm/README.md](README.md)。两者不一致时以原文为准。

# FSM（有限状态机）框架

一个基于 Django 的高性能有限状态机框架，具备 UUID7 优化、声明式转换和完善的状态管理能力。

## 概述

FSM 框架提供：

- **核心基础设施**：抽象的状态基类模型与管理器
- **UUID7 优化**：面向时序优化的状态记录，天然有序
- **声明式转换**：基于 Pydantic 的转换系统，带校验
- **高性能**：针对高并发状态变更进行优化，支持缓存
- **可扩展**：StateManager 是主要扩展点

## 架构

### 核心组件

1. **BaseState**：提供 UUID7 优化的状态跟踪的抽象模型
2. **StateManager**：带智能缓存的高性能状态管理
3. **转换系统（Transition System）**：声明式、基于 Pydantic 的转换与校验
4. **状态注册表（State Registry）**：实体状态、选项和转换的动态注册系统
5. **TransitionExecutor**：编排转换的执行

### 模块架构

```
models.py → registry.py → transitions.py + transition_executor.py → state_manager.py → transition_utils.py
```

- **models.py**：状态基类模型与 UUID7 工具
- **registry.py**：状态模型与转换的注册表
- **transitions.py**：BaseTransition 类与校验逻辑
- **transition_executor.py**：编排转换执行
- **state_manager.py**：**主入口**——具体实现通过继承它扩展
- **transition_utils.py**：基于 `get_state_manager()` 的便捷函数

## 快速开始

### 1. 定义状态选项

```python
from django.db import models
from django.utils.translation import gettext_lazy as _
from fsm.registry import register_state_choices

@register_state_choices('order')
class OrderStateChoices(models.TextChoices):
    CREATED = 'CREATED', _('Created')
    PROCESSING = 'PROCESSING', _('Processing')
    SHIPPED = 'SHIPPED', _('Shipped')
    DELIVERED = 'DELIVERED', _('Delivered')
    CANCELLED = 'CANCELLED', _('Cancelled')
```

### 2. 创建状态模型

```python
from fsm.state_models import BaseState
from fsm.registry import register_state_model

@register_state_model('order')
class OrderState(BaseState):
    # Entity relationship
    order = models.ForeignKey('shop.Order', related_name='fsm_states', on_delete=models.CASCADE)
    
    # Override state field with choices
    state = models.CharField(max_length=50, choices=OrderStateChoices.choices, db_index=True)
    
    # Denormalized fields for performance
    customer_id = models.PositiveIntegerField(db_index=True)
    store_id = models.PositiveIntegerField(db_index=True)
    total_amount = models.DecimalField(max_digits=10, decimal_places=2)
    
    @classmethod
    def get_denormalized_fields(cls, entity):
        """Extract frequently queried fields to avoid JOINs."""
        return {
            'customer_id': entity.customer_id,
            'store_id': entity.store_id,
            'total_amount': entity.total_amount,
        }
    
    class Meta:
        indexes = [
            models.Index(fields=['order_id', '-id'], name='order_current_state_idx'),
        ]
```

### 3. 定义转换

```python
from fsm.transitions import BaseTransition
from fsm.registry import register_state_transition
from pydantic import Field

@register_state_transition('order', 'process_order')
class ProcessOrderTransition(BaseTransition):
    processor_id: int = Field(..., description="ID of user processing the order")
    priority: str = Field('normal', description="Processing priority")
    
    def get_target_state(self, context: Optional[TransitionContext] = None) -> str:
        return OrderStateChoices.PROCESSING
    
    def validate_transition(self, context) -> bool:
        return context.current_state == OrderStateChoices.CREATED
        
    def transition(self, context) -> dict:
        return {
            "processor_id": self.processor_id,
            "priority": self.priority,
            "processed_at": context.timestamp.isoformat()
        }
```

### 4. 执行转换

**主 API - StateManager（可扩展）：**

```python
from fsm.state_manager import StateManager

# This is the primary way to execute transitions
# implementations extend StateManager.execute_transition()
result = StateManager.execute_transition(
    entity=order,
    transition_name='process_order',
    transition_data={'processor_id': 123, 'priority': 'high'},
    user=request.user
)
```

### 5. 查询状态

```python
from fsm.state_manager import get_state_manager

StateManager = get_state_manager()

# Get current state
current_state = StateManager.get_current_state_value(order)

# Get state history
history = StateManager.get_state_history(order)

# Get current state object (full details)
current_state_obj = StateManager.get_current_state_object(order)
```

## 扩展性

**StateManager 是实现自定义扩展的主要入口：**

```python
from fsm.state_manager import StateManager

class MyStateManager(StateManager):
    @classmethod
    def execute_transition(cls, entity, transition_name, **kwargs):
        # Add specific pre-processing
        cls.log_audit(entity, transition_name)
        
        # Call parent implementation  
        result = super().execute_transition(entity, transition_name, **kwargs)
        
        # Add specific post-processing
        cls.notify_systems(result)
        
        return result

# Configure in Django settings
FSM_STATE_MANAGER_CLASS = 'myapp.managers.MyStateManager'
```

`get_state_manager()` 函数确保所有 FSM 操作都使用正确的实现。

## 关键特性

### UUID7 性能优化

- **天然时间序**：UUID7 提供按时间排序的能力，无需单独的时间戳索引
- **高并发**：仅 INSERT 的写入方式消除了锁竞争
- **可扩展**：支持大量状态记录且性能稳定

### 声明式转换

- **Pydantic 校验**：强类型与自动校验
- **可组合逻辑**：转换类可复用、可继承
- **Hook 系统**：转换前后的 hook，用于自定义逻辑

```python
@register_state_transition('order', 'ship_order')
class ShipOrderTransition(BaseTransition):
    tracking_number: str = Field(..., description="Shipping tracking number")
    carrier: str = Field(..., description="Shipping carrier")
    
    def get_target_state(self, context: Optional[TransitionContext] = None) -> str:
        return OrderStateChoices.SHIPPED
    
    def pre_transition_hook(self, context):
        # Called before state change
        self.validate_inventory(context.entity)
    
    def transition(self, context) -> dict:
        return {
            "tracking_number": self.tracking_number,
            "carrier": self.carrier,
            "shipped_at": context.timestamp.isoformat()
        }
    
    def post_transition_hook(self, context, state_record):
        # Called after state change
        self.send_shipping_notification(context.entity, state_record)
```

### 高级状态管理

```python
# Time-range queries using UUID7
from datetime import datetime, timedelta
recent_states = StateManager.get_states_in_time_range(
    entity=order, 
    start_time=datetime.now() - timedelta(hours=24)
)

# Cache management
StateManager.invalidate_cache(order)  # Clear cache for entity
StateManager.warm_cache([order1, order2, order3])  # Pre-populate cache
```

### 注册表系统

```python
from fsm.registry import (
    state_model_registry,
    transition_registry,
    register_state_model,
    register_state_choices,
    register_state_transition,
)

# Access registries directly if needed
model = state_model_registry.get_model('order')
transition = transition_registry.get_transition('order', 'process_order')
```

### 转换工具函数

```python
from fsm.transition_utils import (
    get_available_transitions,
    get_transition_schema,
    validate_transition_data,
)

# Get all transitions for an entity
all_transitions = get_available_transitions(order)

# Get available transitions for an entity
available_transitions = get_available_transitions(order, validate=True)

# Get JSON schema for transition (useful for APIs)
schema = get_transition_schema(ProcessOrderTransition)

# Validate transition data before execution
errors = validate_transition_data(ProcessOrderTransition, data)
```

## 性能特征

- **状态查询**：借助 UUID7 排序，当前状态查询为 O(1)
- **历史查询**：针对时序访问模式优化
- **批量操作**：对数千实体的高效批处理
- **缓存集成**：智能缓存与自动失效
- **内存效率**：状态对象的内存占用极小

## 架构优势

### 清晰的导入层级

- **无循环依赖**：单向导入流，杜绝循环引用
- **无函数级导入**：所有导入位于模块级，保证清晰与性能
- **易于扩展**：以 StateManager 作为中心扩展点

### 关注点分离

- **Registry**：纯存储与读取（不含执行逻辑）
- **Transitions**：校验与业务逻辑（不含状态管理）
- **StateManager**：状态持久化与缓存（主入口）
- **TransitionExecutor**：编排执行（以 StateManager 作为参数）

## 从其他 FSM 库迁移

本框架在设计上与现有 Django FSM 模式兼容，同时通过 UUID7 优化和清晰架构带来显著的性能提升。

## 最佳实践

1. **始终使用 StateManager.execute_transition()**
2. **扩展 StateManager** 做进一步定制
3. **对流式查询字段使用反规范化字段**
4. **利用 UUID7 排序**做时序查询
5. **在转换类中实现完善的校验**
6. **使用注册表装饰器**完成干净的注册

## 贡献

贡献时请：
- 保持清晰的导入层级
- 保持框架代码通用、可复用
- 为 UUID7 优化补充性能测试
- 记录扩展点与定制选项
- 确保可扩展性不被破坏
- 添加 pytest 时，适当时使用并扩展 `fsm/tests/helpers.py` 中的可复用辅助函数

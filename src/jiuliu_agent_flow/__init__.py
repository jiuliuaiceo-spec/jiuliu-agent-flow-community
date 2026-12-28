"""Durable coordination between explicitly named agents."""

from ._machine import HubError as FlowError
from .agent import Agent, TaskContext
from .flow import Flow

__version__ = "0.2.0"
__all__ = ["Agent", "TaskContext", "Flow", "FlowError", "__version__"]

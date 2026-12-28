"""Local, durable coordination between explicitly named agents."""

from ._machine import HubError as FlowError
from .flow import Flow

__version__ = "0.1.0"
__all__ = ["Flow", "FlowError", "__version__"]

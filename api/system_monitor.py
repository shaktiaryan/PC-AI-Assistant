#!/usr/bin/env python3
"""
System monitoring API endpoints
"""

from fastapi import APIRouter, HTTPException
from typing import Dict, List, Any
import psutil
import platform
import time
from datetime import datetime

try:
    import GPUtil
    GPU_AVAILABLE = True
except ImportError:
    GPU_AVAILABLE = False
except Exception as e:
    # Handle other issues like distutils not being available in Python 3.13+
    GPU_AVAILABLE = False

router = APIRouter()

@router.get("/overview")
async def get_system_overview() -> Dict[str, Any]:
    """Get general system information overview"""
    try:
        boot_time = datetime.fromtimestamp(psutil.boot_time())
        return {
            "hostname": platform.node(),
            "platform": platform.system(),
            "platform_release": platform.release(),
            "platform_version": platform.version(),
            "architecture": platform.machine(),
            "processor": platform.processor(),
            "boot_time": boot_time.isoformat(),
            "users": [{"name": user.name, "terminal": user.terminal} for user in psutil.users()]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting system overview: {str(e)}")

@router.get("/cpu")
async def get_cpu_info() -> Dict[str, Any]:
    """Get CPU usage and information"""
    try:
        # Get CPU percentages - use shorter interval for faster response
        cpu_percent_overall = psutil.cpu_percent(interval=0.1)  # Reduced from 1 second
        # Get per-core without additional delay
        cpu_percent_per_core = psutil.cpu_percent(interval=0, percpu=True)
        
        cpu_freq = psutil.cpu_freq()
        cpu_count = psutil.cpu_count()
        
        # Get CPU temperature (if available)
        temps = None
        try:
            if hasattr(psutil, "sensors_temperatures"):
                temp_info = psutil.sensors_temperatures()
                if temp_info:
                    temps = {}
                    for name, entries in temp_info.items():
                        temps[name] = [{"label": entry.label or f"Core {i}", 
                                      "current": entry.current, 
                                      "high": entry.high, 
                                      "critical": entry.critical} 
                                     for i, entry in enumerate(entries)]
        except (AttributeError, OSError) as e:
            # Specific exception handling instead of bare except
            temps = None
            
        return {
            "usage_percent": round(cpu_percent_overall, 2),
            "usage_per_core": [round(x, 2) for x in cpu_percent_per_core],
            "frequency": {
                "current": round(cpu_freq.current, 2) if cpu_freq else None,
                "min": round(cpu_freq.min, 2) if cpu_freq else None,
                "max": round(cpu_freq.max, 2) if cpu_freq else None
            },
            "core_count": {
                "physical": cpu_count,
                "logical": psutil.cpu_count(logical=True)
            },
            "load_average": list(psutil.getloadavg()) if hasattr(psutil, 'getloadavg') else None,
            "temperatures": temps
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting CPU info: {str(e)}")

@router.get("/memory")
async def get_memory_info() -> Dict[str, Any]:
    """Get memory usage information"""
    try:
        virtual_mem = psutil.virtual_memory()
        swap_mem = psutil.swap_memory()
        
        return {
            "virtual": {
                "total": virtual_mem.total,
                "available": virtual_mem.available,
                "used": virtual_mem.used,
                "free": virtual_mem.free,
                "percent": round(virtual_mem.percent, 2),
                "active": getattr(virtual_mem, 'active', None),
                "inactive": getattr(virtual_mem, 'inactive', None),
                "buffers": getattr(virtual_mem, 'buffers', None),
                "cached": getattr(virtual_mem, 'cached', None)
            },
            "swap": {
                "total": swap_mem.total,
                "used": swap_mem.used,
                "free": swap_mem.free,
                "percent": round(swap_mem.percent, 2),
                "sin": swap_mem.sin,
                "sout": swap_mem.sout
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting memory info: {str(e)}")

@router.get("/disk")
async def get_disk_info() -> Dict[str, Any]:
    """Get disk usage information"""
    try:
        partitions = psutil.disk_partitions()
        disk_info = []
        
        for partition in partitions:
            try:
                partition_usage = psutil.disk_usage(partition.mountpoint)
                disk_info.append({
                    "device": partition.device,
                    "mountpoint": partition.mountpoint,
                    "file_system": partition.fstype,
                    "total": partition_usage.total,
                    "used": partition_usage.used,
                    "free": partition_usage.free,
                    "percent": round((partition_usage.used / partition_usage.total) * 100, 2)
                })
            except PermissionError:
                # Can't access this partition
                continue
                
        # Get disk I/O statistics
        disk_io = psutil.disk_io_counters()
        io_stats = None
        if disk_io:
            io_stats = {
                "read_count": disk_io.read_count,
                "write_count": disk_io.write_count,
                "read_bytes": disk_io.read_bytes,
                "write_bytes": disk_io.write_bytes,
                "read_time": disk_io.read_time,
                "write_time": disk_io.write_time
            }
            
        return {
            "partitions": disk_info,
            "io_statistics": io_stats
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting disk info: {str(e)}")

def get_gpu_info_windows():
    """Get GPU information using Windows WMI"""
    try:
        import subprocess
        import json
        
        # Try using nvidia-smi if available
        try:
            result = subprocess.run([
                'nvidia-smi', '--query-gpu=name,utilization.gpu,memory.used,memory.total,temperature.gpu',
                '--format=csv,noheader,nounits'
            ], capture_output=True, text=True, timeout=10)
            
            if result.returncode == 0:
                lines = result.stdout.strip().split('\n')
                gpus = []
                for i, line in enumerate(lines):
                    if line.strip():
                        parts = [p.strip() for p in line.split(',')]
                        if len(parts) >= 5:
                            gpus.append({
                                "id": i,
                                "name": parts[0],
                                "load": float(parts[1]) if parts[1] != '[Not Supported]' else 0,
                                "memory_used": int(parts[2]) if parts[2] != '[Not Supported]' else 0,
                                "memory_total": int(parts[3]) if parts[3] != '[Not Supported]' else 0,
                                "memory_util": (int(parts[2]) / int(parts[3]) * 100) if parts[2] != '[Not Supported]' and parts[3] != '[Not Supported]' and int(parts[3]) > 0 else 0,
                                "memory_free": int(parts[3]) - int(parts[2]) if parts[2] != '[Not Supported]' and parts[3] != '[Not Supported]' else 0,
                                "temperature": float(parts[4]) if parts[4] != '[Not Supported]' else 0,
                                "uuid": f"nvidia-{i}"
                            })
                
                if gpus:
                    return {
                        "available": True,
                        "count": len(gpus),
                        "gpus": gpus,
                        "method": "nvidia-smi"
                    }
        except (subprocess.TimeoutExpired, FileNotFoundError, subprocess.SubprocessError):
            pass
        
        # Try using wmic for basic GPU info
        try:
            result = subprocess.run([
                'wmic', 'path', 'win32_VideoController', 'get', 'name,AdapterRAM', '/format:csv'
            ], capture_output=True, text=True, timeout=10)
            
            if result.returncode == 0:
                lines = result.stdout.strip().split('\n')[1:]  # Skip header
                gpus = []
                for i, line in enumerate(lines):
                    if line.strip() and ',' in line:
                        parts = [p.strip() for p in line.split(',')]
                        if len(parts) >= 3 and parts[1] and parts[2]:
                            memory_mb = int(parts[1]) // (1024 * 1024) if parts[1].isdigit() else 0
                            gpus.append({
                                "id": i,
                                "name": parts[2],
                                "load": 0,  # Not available via wmic
                                "memory_used": 0,  # Not available via wmic
                                "memory_total": memory_mb,
                                "memory_util": 0,  # Not available via wmic
                                "memory_free": memory_mb,
                                "temperature": 0,  # Not available via wmic
                                "uuid": f"wmi-{i}"
                            })
                
                if gpus:
                    return {
                        "available": True,
                        "count": len(gpus),
                        "gpus": gpus,
                        "method": "wmic",
                        "note": "Limited information available - install NVIDIA drivers for detailed metrics"
                    }
        except (subprocess.TimeoutExpired, FileNotFoundError, subprocess.SubprocessError):
            pass
            
        return {
            "available": False,
            "message": "No GPU monitoring method available"
        }
        
    except Exception as e:
        return {
            "available": False,
            "error": f"GPU monitoring error: {str(e)}"
        }

@router.get("/gpu")
async def get_gpu_info() -> Dict[str, Any]:
    """Get GPU usage and information"""
    try:
        if not GPU_AVAILABLE:
            # Use alternative Windows-based GPU monitoring
            return get_gpu_info_windows()
            
        gpus = GPUtil.getGPUs()
        gpu_list = []
        
        for gpu in gpus:
            gpu_list.append({
                "id": gpu.id,
                "name": gpu.name,
                "load": round(gpu.load * 100, 2),
                "memory_util": round(gpu.memoryUtil * 100, 2),
                "memory_total": gpu.memoryTotal,
                "memory_used": gpu.memoryUsed,
                "memory_free": gpu.memoryFree,
                "temperature": gpu.temperature,
                "uuid": gpu.uuid
            })
            
        return {
            "available": True,
            "count": len(gpu_list),
            "gpus": gpu_list,
            "method": "GPUtil"
        }
    except Exception as e:
        # Fallback to Windows method
        return get_gpu_info_windows()

@router.get("/battery")
async def get_battery_info() -> Dict[str, Any]:
    """Get battery information"""
    try:
        if not hasattr(psutil, "sensors_battery"):
            return {
                "available": False,
                "message": "Battery monitoring not supported on this platform"
            }
            
        battery = psutil.sensors_battery()
        if battery is None:
            return {
                "available": False,
                "message": "No battery found"
            }
            
        return {
            "available": True,
            "percent": round(battery.percent, 2),
            "seconds_left": battery.secsleft if battery.secsleft != psutil.POWER_TIME_UNLIMITED else None,
            "power_plugged": battery.power_plugged
        }
    except Exception as e:
        return {
            "available": False,
            "error": str(e)
        }

@router.get("/network")
async def get_network_info() -> Dict[str, Any]:
    """Get network usage information"""
    try:
        # Get network I/O statistics
        net_io = psutil.net_io_counters()
        
        # Get network interfaces
        interfaces = {}
        net_if_stats = psutil.net_if_stats()
        net_if_addrs = psutil.net_if_addrs()
        
        for interface_name in net_if_stats:
            interface_stats = net_if_stats[interface_name]
            interface_addrs = net_if_addrs.get(interface_name, [])
            
            addresses = []
            for addr in interface_addrs:
                addresses.append({
                    "family": str(addr.family),
                    "address": addr.address,
                    "netmask": addr.netmask,
                    "broadcast": addr.broadcast
                })
                
            interfaces[interface_name] = {
                "is_up": interface_stats.isup,
                "duplex": str(interface_stats.duplex),
                "speed": interface_stats.speed,
                "mtu": interface_stats.mtu,
                "addresses": addresses
            }
            
        return {
            "total_io": {
                "bytes_sent": net_io.bytes_sent,
                "bytes_recv": net_io.bytes_recv,
                "packets_sent": net_io.packets_sent,
                "packets_recv": net_io.packets_recv,
                "errin": net_io.errin,
                "errout": net_io.errout,
                "dropin": net_io.dropin,
                "dropout": net_io.dropout
            },
            "interfaces": interfaces
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting network info: {str(e)}")

@router.get("/processes")
async def get_top_processes(limit: int = 10) -> List[Dict[str, Any]]:
    """Get top processes by CPU usage"""
    try:
        processes = []
        for proc in psutil.process_iter(['pid', 'name', 'cpu_percent', 'memory_percent', 'status']):
            try:
                processes.append(proc.info)
            except (psutil.NoSuchProcess, psutil.AccessDenied):
                pass
                
        # Sort by CPU usage
        processes.sort(key=lambda x: x['cpu_percent'] or 0, reverse=True)
        
        return processes[:limit]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting process info: {str(e)}")

@router.get("/all")
async def get_all_system_info() -> Dict[str, Any]:
    """Get all system information in one call"""
    try:
        return {
            "timestamp": datetime.now().isoformat(),
            "overview": await get_system_overview(),
            "cpu": await get_cpu_info(),
            "memory": await get_memory_info(),
            "disk": await get_disk_info(),
            "gpu": await get_gpu_info(),
            "battery": await get_battery_info(),
            "network": await get_network_info(),
            "top_processes": await get_top_processes(5)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting system info: {str(e)}")
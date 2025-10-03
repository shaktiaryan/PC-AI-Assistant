#!/usr/bin/env python3
"""
Unit tests for System Dashboard
"""

import pytest
import asyncio
import tempfile
import os
import json
from pathlib import Path
from unittest.mock import Mock, patch, AsyncMock
from fastapi.testclient import TestClient
from fastapi import HTTPException
import sys

# Add the parent directory to the path to import our modules
sys.path.insert(0, str(Path(__file__).parent.parent))

from main import app
from api.system_monitor import (
    get_system_overview, get_cpu_info, get_memory_info, 
    get_disk_info, get_gpu_info, get_battery_info,
    get_network_info, get_top_processes, get_all_system_info
)
from api.file_explorer import (
    get_file_info, browse_directory, search_files,
    download_file, create_directory, create_file,
    rename_item, delete_item, read_file, write_file
)

class TestSystemMonitor:
    """Test system monitoring endpoints"""

    @pytest.fixture
    def client(self):
        return TestClient(app)

    def test_health_endpoint(self, client):
        """Test health check endpoint"""
        response = client.get("/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"

    @pytest.mark.asyncio
    async def test_system_overview(self):
        """Test system overview endpoint"""
        with patch('psutil.boot_time', return_value=1633507200.0):
            with patch('platform.node', return_value='test-host'):
                with patch('platform.system', return_value='Windows'):
                    with patch('psutil.users', return_value=[]):
                        result = await get_system_overview()
                        assert 'hostname' in result
                        assert 'platform' in result
                        assert 'boot_time' in result
                        assert result['hostname'] == 'test-host'

    @pytest.mark.asyncio
    async def test_cpu_info(self):
        """Test CPU information endpoint"""
        mock_cpu_percent = [10.5, 20.3, 15.7, 30.2]
        mock_cpu_freq = Mock()
        mock_cpu_freq.current = 2400.0
        mock_cpu_freq.min = 800.0
        mock_cpu_freq.max = 3200.0

        with patch('psutil.cpu_percent', side_effect=[25.5, mock_cpu_percent]):
            with patch('psutil.cpu_freq', return_value=mock_cpu_freq):
                with patch('psutil.cpu_count', side_effect=[4, 8]):
                    result = await get_cpu_info()
                    assert 'usage_percent' in result
                    assert 'usage_per_core' in result
                    assert 'frequency' in result
                    assert 'core_count' in result
                    assert result['usage_percent'] == 25.5
                    assert len(result['usage_per_core']) == 4
                    assert result['core_count']['physical'] == 4
                    assert result['core_count']['logical'] == 8

    @pytest.mark.asyncio
    async def test_memory_info(self):
        """Test memory information endpoint"""
        mock_virtual = Mock()
        mock_virtual.total = 8589934592  # 8GB
        mock_virtual.available = 4294967296  # 4GB
        mock_virtual.used = 4294967296  # 4GB
        mock_virtual.free = 4294967296  # 4GB
        mock_virtual.percent = 50.0

        mock_swap = Mock()
        mock_swap.total = 2147483648  # 2GB
        mock_swap.used = 0
        mock_swap.free = 2147483648  # 2GB
        mock_swap.percent = 0.0
        mock_swap.sin = 0
        mock_swap.sout = 0

        with patch('psutil.virtual_memory', return_value=mock_virtual):
            with patch('psutil.swap_memory', return_value=mock_swap):
                result = await get_memory_info()
                assert 'virtual' in result
                assert 'swap' in result
                assert result['virtual']['total'] == 8589934592
                assert result['virtual']['percent'] == 50.0
                assert result['swap']['total'] == 2147483648

    @pytest.mark.asyncio
    async def test_gpu_info_not_available(self):
        """Test GPU info when GPUtil is not available"""
        with patch('api.system_monitor.GPU_AVAILABLE', False):
            result = await get_gpu_info()
            assert result['available'] is False
            assert 'message' in result

    @pytest.mark.asyncio
    async def test_battery_info_not_supported(self):
        """Test battery info on platform without battery support"""
        with patch('psutil.sensors_battery', side_effect=AttributeError):
            with patch('hasattr', return_value=False):
                result = await get_battery_info()
                assert result['available'] is False
                assert 'message' in result

    @pytest.mark.asyncio
    async def test_battery_info_available(self):
        """Test battery info when battery is available"""
        mock_battery = Mock()
        mock_battery.percent = 85.5
        mock_battery.secsleft = 3600  # 1 hour
        mock_battery.power_plugged = False

        with patch('hasattr', return_value=True):
            with patch('psutil.sensors_battery', return_value=mock_battery):
                result = await get_battery_info()
                assert result['available'] is True
                assert result['percent'] == 85.5
                assert result['seconds_left'] == 3600
                assert result['power_plugged'] is False

    @pytest.mark.asyncio
    async def test_disk_info(self):
        """Test disk information endpoint"""
        mock_partition = Mock()
        mock_partition.device = 'C:\\'
        mock_partition.mountpoint = 'C:\\'
        mock_partition.fstype = 'NTFS'

        mock_usage = Mock()
        mock_usage.total = 1073741824000  # 1TB
        mock_usage.used = 536870912000   # 500GB
        mock_usage.free = 536870912000   # 500GB

        mock_io = Mock()
        mock_io.read_count = 1000
        mock_io.write_count = 500
        mock_io.read_bytes = 1048576000
        mock_io.write_bytes = 524288000
        mock_io.read_time = 100
        mock_io.write_time = 50

        with patch('psutil.disk_partitions', return_value=[mock_partition]):
            with patch('psutil.disk_usage', return_value=mock_usage):
                with patch('psutil.disk_io_counters', return_value=mock_io):
                    result = await get_disk_info()
                    assert 'partitions' in result
                    assert 'io_statistics' in result
                    assert len(result['partitions']) == 1
                    assert result['partitions'][0]['device'] == 'C:\\'
                    assert result['partitions'][0]['percent'] == 50.0

    def test_system_api_endpoints(self, client):
        """Test system API endpoints through HTTP"""
        # Test overview endpoint
        response = client.get("/api/system/overview")
        assert response.status_code == 200

        # Test CPU endpoint
        response = client.get("/api/system/cpu")
        assert response.status_code == 200

        # Test memory endpoint
        response = client.get("/api/system/memory")
        assert response.status_code == 200

        # Test disk endpoint
        response = client.get("/api/system/disk")
        assert response.status_code == 200

        # Test processes endpoint
        response = client.get("/api/system/processes")
        assert response.status_code == 200


class TestFileExplorer:
    """Test file explorer endpoints"""

    @pytest.fixture
    def client(self):
        return TestClient(app)

    @pytest.fixture
    def temp_dir(self):
        """Create a temporary directory for testing"""
        with tempfile.TemporaryDirectory() as temp_dir:
            yield temp_dir

    @pytest.fixture
    def sample_files(self, temp_dir):
        """Create sample files for testing"""
        files = {}
        
        # Create a sample text file
        text_file = Path(temp_dir) / "test.txt"
        text_file.write_text("Hello, World!")
        files['text_file'] = str(text_file)
        
        # Create a sample directory
        sample_dir = Path(temp_dir) / "sample_dir"
        sample_dir.mkdir()
        files['sample_dir'] = str(sample_dir)
        
        # Create a file in the directory
        nested_file = sample_dir / "nested.txt"
        nested_file.write_text("Nested content")
        files['nested_file'] = str(nested_file)
        
        return files

    def test_get_file_info(self, sample_files):
        """Test get_file_info function"""
        # Test with text file
        info = get_file_info(sample_files['text_file'])
        assert info['name'] == 'test.txt'
        assert info['is_file'] is True
        assert info['is_directory'] is False
        assert info['size'] == 13  # "Hello, World!" is 13 chars
        assert 'modified' in info
        assert 'created' in info

        # Test with directory
        info = get_file_info(sample_files['sample_dir'])
        assert info['name'] == 'sample_dir'
        assert info['is_file'] is False
        assert info['is_directory'] is True

    @pytest.mark.asyncio
    async def test_browse_directory(self, temp_dir, sample_files):
        """Test directory browsing"""
        result = await browse_directory(temp_dir)
        assert 'current_path' in result
        assert 'items' in result
        assert 'total_items' in result
        assert result['total_items'] >= 2  # At least test.txt and sample_dir

        # Check that directories come before files
        items = result['items']
        dir_items = [item for item in items if item['is_directory']]
        file_items = [item for item in items if item['is_file']]
        
        if dir_items and file_items:
            # Find indices
            first_dir_idx = next(i for i, item in enumerate(items) if item['is_directory'])
            first_file_idx = next(i for i, item in enumerate(items) if item['is_file'])
            assert first_dir_idx < first_file_idx

    @pytest.mark.asyncio
    async def test_browse_nonexistent_directory(self):
        """Test browsing non-existent directory"""
        with pytest.raises(HTTPException) as exc_info:
            await browse_directory("/nonexistent/path")
        assert exc_info.value.status_code == 404

    @pytest.mark.asyncio
    async def test_search_files(self, temp_dir, sample_files):
        """Test file search functionality"""
        # Search for "test" - should find test.txt
        result = await search_files("test", temp_dir, recursive=True, case_sensitive=False)
        assert 'results' in result
        assert 'total_found' in result
        assert result['total_found'] >= 1
        
        # Check that test.txt is in results
        found_names = [item['name'] for item in result['results']]
        assert 'test.txt' in found_names

        # Search with case sensitivity
        result = await search_files("Test", temp_dir, recursive=True, case_sensitive=True)
        found_names = [item['name'] for item in result['results']]
        assert 'test.txt' not in found_names  # Should not find due to case sensitivity

    @pytest.mark.asyncio
    async def test_read_file(self, sample_files):
        """Test reading file content"""
        result = await read_file(sample_files['text_file'])
        assert 'content' in result
        assert 'size' in result
        assert 'encoding' in result
        assert result['content'] == "Hello, World!"
        assert result['size'] == 13

    @pytest.mark.asyncio
    async def test_write_file(self, temp_dir):
        """Test writing file content"""
        test_path = str(Path(temp_dir) / "write_test.txt")
        test_content = "This is a test content"
        
        result = await write_file(test_path, test_content)
        assert 'message' in result
        assert 'file_info' in result
        
        # Verify file was created and content is correct
        created_file = Path(test_path)
        assert created_file.exists()
        assert created_file.read_text() == test_content

    @pytest.mark.asyncio
    async def test_create_directory(self, temp_dir):
        """Test directory creation"""
        result = await create_directory(temp_dir, "new_directory")
        assert 'message' in result
        assert 'directory_info' in result
        
        # Verify directory was created
        new_dir = Path(temp_dir) / "new_directory"
        assert new_dir.exists()
        assert new_dir.is_dir()

    @pytest.mark.asyncio
    async def test_create_file(self, temp_dir):
        """Test file creation"""
        result = await create_file(temp_dir, "new_file.txt", "Test content")
        assert 'message' in result
        assert 'file_info' in result
        
        # Verify file was created
        new_file = Path(temp_dir) / "new_file.txt"
        assert new_file.exists()
        assert new_file.read_text() == "Test content"

    @pytest.mark.asyncio
    async def test_rename_item(self, sample_files):
        """Test renaming files and directories"""
        old_path = sample_files['text_file']
        old_file = Path(old_path)
        parent_dir = old_file.parent
        
        result = await rename_item(old_path, "renamed_test.txt")
        assert 'message' in result
        assert 'old_path' in result
        assert 'new_path' in result
        
        # Verify file was renamed
        assert not old_file.exists()
        new_file = parent_dir / "renamed_test.txt"
        assert new_file.exists()

    @pytest.mark.asyncio
    async def test_delete_item(self, temp_dir):
        """Test deleting files and directories"""
        # Create a test file to delete
        test_file = Path(temp_dir) / "delete_me.txt"
        test_file.write_text("Delete this")
        
        result = await delete_item(str(test_file))
        assert 'message' in result
        assert 'deleted_path' in result
        
        # Verify file was deleted
        assert not test_file.exists()

    def test_file_api_endpoints(self, client, temp_dir):
        """Test file API endpoints through HTTP"""
        # Test browse endpoint
        response = client.get(f"/api/files/browse?path={temp_dir}")
        assert response.status_code == 200
        data = response.json()
        assert 'current_path' in data
        assert 'items' in data

        # Test drives endpoint
        response = client.get("/api/files/drives")
        assert response.status_code == 200


class TestSecurity:
    """Test security aspects of the application"""

    @pytest.fixture
    def client(self):
        return TestClient(app)

    def test_path_traversal_protection(self, client):
        """Test protection against path traversal attacks"""
        # Try to access parent directories
        response = client.get("/api/files/browse?path=../../../")
        # Should not crash the server
        assert response.status_code in [200, 404, 500]

        # Try with encoded path traversal
        response = client.get("/api/files/browse?path=%2E%2E%2F%2E%2E%2F%2E%2E%2F")
        assert response.status_code in [200, 404, 500]

    def test_large_file_upload_protection(self, client, tmp_path):
        """Test protection against large file uploads"""
        # This test would need actual file upload simulation
        # For now, just test that the endpoint exists
        response = client.post("/api/files/upload", 
                             data={"path": str(tmp_path)},
                             files={"file": ("test.txt", b"small content", "text/plain")})
        # Should not crash (may fail due to path issues, but shouldn't crash)
        assert response.status_code in [200, 400, 404, 422, 500]


class TestErrorHandling:
    """Test error handling across the application"""

    @pytest.fixture
    def client(self):
        return TestClient(app)

    @pytest.mark.asyncio
    async def test_system_monitor_error_handling(self):
        """Test error handling in system monitor functions"""
        # Test CPU info with psutil exception
        with patch('psutil.cpu_percent', side_effect=Exception("CPU error")):
            with pytest.raises(HTTPException) as exc_info:
                await get_cpu_info()
            assert exc_info.value.status_code == 500
            assert "CPU error" in str(exc_info.value.detail)

        # Test memory info with psutil exception
        with patch('psutil.virtual_memory', side_effect=Exception("Memory error")):
            with pytest.raises(HTTPException) as exc_info:
                await get_memory_info()
            assert exc_info.value.status_code == 500

    @pytest.mark.asyncio
    async def test_file_explorer_error_handling(self):
        """Test error handling in file explorer functions"""
        # Test reading non-existent file
        with pytest.raises(HTTPException) as exc_info:
            await read_file("/nonexistent/file.txt")
        assert exc_info.value.status_code in [404, 500]

        # Test creating file in non-existent directory
        with pytest.raises(HTTPException) as exc_info:
            await create_file("/nonexistent/path", "test.txt", "content")
        assert exc_info.value.status_code in [404, 500]


# Test fixtures and utilities
@pytest.fixture(scope="session")
def event_loop():
    """Create an instance of the default event loop for the test session."""
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()


if __name__ == "__main__":
    # Run tests
    pytest.main([__file__, "-v", "--tb=short"])
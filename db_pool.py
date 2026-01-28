"""
Database connection pooling for improved performance.

This module provides a simple connection pool for pyodbc connections.
Instead of creating a new database connection for every request, we maintain
a pool of reusable connections.
"""
import os
import pyodbc
import threading
from queue import Queue, Empty
from typing import Optional

# Database configuration
DB_PATH = os.getenv(
    'DB_PATH',
    r"C:\Users\AndrewHess\Putnam Hill Capital Partners\PHCP Team - Fund Formation Documents\Data\PH Data.accdb"
)
CONN_STR = (
    r"DRIVER={Microsoft Access Driver (*.mdb, *.accdb)};"
    f"DBQ={DB_PATH};"
)

# Pool configuration
POOL_SIZE = int(os.getenv('DB_POOL_SIZE', '5'))
POOL_TIMEOUT = float(os.getenv('DB_POOL_TIMEOUT', '30'))


class ConnectionPool:
    """Simple connection pool for database connections."""

    def __init__(self, connection_string: str, pool_size: int = 5):
        self.connection_string = connection_string
        self.pool_size = pool_size
        self.pool = Queue(maxsize=pool_size)
        self.lock = threading.Lock()
        self._initialize_pool()

    def _initialize_pool(self):
        """Pre-create connections for the pool."""
        for _ in range(self.pool_size):
            try:
                conn = pyodbc.connect(self.connection_string)
                self.pool.put(conn)
            except Exception as e:
                print(f"Warning: Failed to create pooled connection: {e}")

    def get_connection(self, timeout: float = 30) -> pyodbc.Connection:
        """
        Get a connection from the pool.

        Args:
            timeout: Maximum time to wait for a connection (seconds)

        Returns:
            A database connection

        Raises:
            Empty: If no connection is available within timeout
        """
        try:
            conn = self.pool.get(timeout=timeout)
            # Test if connection is still valid
            try:
                conn.execute("SELECT 1")
            except Exception:
                # Connection is stale, create a new one
                conn = pyodbc.connect(self.connection_string)
            return conn
        except Empty:
            # Pool is exhausted, create a temporary connection
            # This is not ideal but prevents blocking
            return pyodbc.connect(self.connection_string)

    def return_connection(self, conn: pyodbc.Connection):
        """
        Return a connection to the pool.

        Args:
            conn: The connection to return
        """
        try:
            # Try to rollback any pending transactions
            conn.rollback()
            self.pool.put_nowait(conn)
        except Exception:
            # Pool is full or connection is bad, just close it
            try:
                conn.close()
            except Exception:
                pass

    def close_all(self):
        """Close all connections in the pool."""
        while not self.pool.empty():
            try:
                conn = self.pool.get_nowait()
                conn.close()
            except Exception:
                pass


# Global connection pool instance
_pool: Optional[ConnectionPool] = None
_pool_lock = threading.Lock()


def get_pool() -> ConnectionPool:
    """Get or create the global connection pool."""
    global _pool
    if _pool is None:
        with _pool_lock:
            if _pool is None:
                _pool = ConnectionPool(CONN_STR, POOL_SIZE)
    return _pool


def get_connection() -> pyodbc.Connection:
    """
    Get a database connection from the pool.

    Returns:
        A database connection. Remember to return it to the pool
        using return_connection() when done.
    """
    return get_pool().get_connection(POOL_TIMEOUT)


def return_connection(conn: pyodbc.Connection):
    """
    Return a connection to the pool.

    Args:
        conn: The connection to return
    """
    get_pool().return_connection(conn)


class PooledConnection:
    """Context manager for pooled database connections."""

    def __init__(self):
        self.conn = None

    def __enter__(self) -> pyodbc.Connection:
        self.conn = get_connection()
        return self.conn

    def __exit__(self, exc_type, exc_val, exc_tb):
        if self.conn:
            return_connection(self.conn)

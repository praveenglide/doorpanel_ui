import socket
import os

# Define the path for the UNIX socket
socket_path = '/tmp/mysock'

# Make sure the socket does not already exist
try:
    os.unlink(socket_path)
except OSError:
    if os.path.exists(socket_path):
        raise

# Create a new socket using UNIX as the domain
server = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)

# Bind the socket to the path
server.bind(socket_path)

# Listen for incoming connections
server.listen()

print("Server is running. Waiting for connections...")

try:
    while True:
        # Accept a connection
        connection, client_address = server.accept()
        try:
            print('Connection from', client_address)

            # Receive the data in small chunks and retransmit it
            while True:
                data = connection.recv(16)
                if data:
                    print('Received:', data.decode())
                    connection.sendall(data)
                else:
                    print('No more data from', client_address)
                    break
        finally:
            # Clean up the connection
            connection.close()
except KeyboardInterrupt:
    print("Server is shutting down.")
    server.close()
    os.unlink(socket_path)
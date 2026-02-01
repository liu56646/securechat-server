const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// 存储在线设备
const onlineDevices = new Map();

app.use(cors());
app.use(express.json());

// 健康检查
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date(),
    device_count: onlineDevices.size
  });
});

// 设备注册
app.post('/register', (req, res) => {
  const { device_id, device_name, public_ip, public_port, network_type } = req.body;
  
  if (!device_id || !device_name) {
    return res.status(400).json({ error: 'Device ID and name are required' });
  }
  
  // 存储设备信息
  onlineDevices.set(device_id, {
    device_id,
    device_name,
    public_ip,
    public_port,
    network_type,
    timestamp: Date.now()
  });
  
  console.log(`Device registered: ${device_name} (${device_id})`);
  res.json({ 
    success: true, 
    message: 'Device registered successfully',
    device_count: onlineDevices.size
  });
});

// 获取在线设备列表
app.get('/devices', (req, res) => {
  const devices = Array.from(onlineDevices.values());
  res.json({ devices });
});

// WebSocket连接处理
wss.on('connection', (ws) => {
  console.log('New WebSocket connection');
  
  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      
      switch (data.action) {
        case 'register':
          // WebSocket方式注册设备
          if (data.device_id && data.device_name) {
            onlineDevices.set(data.device_id, {
              ...data,
              timestamp: Date.now()
            });
            console.log(`Device registered via WebSocket: ${data.device_name}`);
            ws.send(JSON.stringify({
              action: 'registered',
              success: true
            }));
          }
          break;
          
        case 'get_devices':
          // 发送设备列表
          const devices = Array.from(onlineDevices.values());
          ws.send(JSON.stringify({
            action: 'devices_list',
            devices
          }));
          break;
          
        case 'relay_message':
          // 消息中继
          if (data.target_id && data.message) {
            console.log(`Relaying message to: ${data.target_id}`);
            // 这里可以实现消息中继逻辑
          }
          break;
          
        default:
          console.log('Unknown WebSocket message:', data.action);
      }
    } catch (error) {
      console.error('Error processing WebSocket message:', error);
    }
  });
  
  ws.on('close', () => {
    console.log('WebSocket connection closed');
  });
  
  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
  });
});

// 定期清理离线设备（15分钟无活动）
setInterval(() => {
  const now = Date.now();
  const threshold = 15 * 60 * 1000;
  
  for (const [deviceId, device] of onlineDevices.entries()) {
    if (now - device.timestamp > threshold) {
      onlineDevices.delete(deviceId);
      console.log(`Device removed (inactive): ${device.device_name}`);
    }
  }
}, 60000); // 每分钟检查一次

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`========================================`);
  console.log(`SecureEnclave Chat Server`);
  console.log(`========================================`);
  console.log(`Server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Devices endpoint: http://localhost:${PORT}/devices`);
  console.log(`Registration endpoint: POST http://localhost:${PORT}/register`);
  console.log(`WebSocket endpoint: ws://localhost:${PORT}`);
  console.log(`========================================`);
});

// 错误处理
process.on('unhandledRejection', (error) => {
  console.error('Unhandled Rejection:', error);
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});
# SecureChat Server（原型）

> 基于 Express + WebSocket 的设备注册与在线发现服务原型。**消息中继尚未实现，当前不具备端到端加密能力，仅适合本地开发和协议验证。**

## 当前能力

- 设备通过 HTTP 或 WebSocket 注册，记录设备 ID、名称、网络地址和端口
- 查询当前在线设备列表
- 每分钟清理一次超过 15 分钟未更新的设备记录
- 提供 `/health` 健康检查

## 运行

需要 Node.js 16 或更高版本。

```bash
npm install
npm start
# 可选：指定端口
PORT=8080 npm start
```

默认监听 `3000` 端口，HTTP 与 WebSocket 共用同一端口。

## HTTP 接口

| 方法 | 路径 | 说明 |
|---|---|---|
| `GET` | `/health` | 返回服务状态与当前设备数 |
| `POST` | `/register` | 注册设备；必填字段为 `device_id`、`device_name` |
| `GET` | `/devices` | 返回内存中的在线设备列表 |

注册示例：

```bash
curl -X POST http://127.0.0.1:3000/register \
  -H "Content-Type: application/json" \
  -d '{"device_id":"demo","device_name":"Demo Phone","public_ip":"127.0.0.1","public_port":9000,"network_type":"wifi"}'
```

## WebSocket 协议

连接 `ws://127.0.0.1:3000`，发送 JSON 文本消息：

| `action` | 必需字段 | 当前行为 |
|---|---|---|
| `register` | `device_id`、`device_name` | 注册或刷新设备，回复 `registered` 事件 |
| `get_devices` | 无 | 回复 `devices_list` 事件 |
| `relay_message` | `target_id`、`message` | 仅打印日志，**尚未中继消息** |

## 已知限制

- 没有认证、授权或消息加密，任何人都可以注册设备、查询设备列表
- CORS 对所有来源开放，除字段存在性外没有输入校验
- 设备信息只保存在单进程内存中，服务重启即丢失；实例之间不共享状态
- 未实现心跳、消息持久化、离线消息、NAT 穿透或真正的消息中继
- `package.json` 的 `test` 脚本只进行 `node --check server.js` 语法检查，尚无自动化测试套件

因此这是一个早期原型，请仅在可信的本地网络中使用，不要直接暴露到公网，也不要用于传输敏感信息。

## 后续方向

- 为设备注册与消息中继增加身份认证和端到端加密握手
- 实现 `relay_message` 的目标路由与在线状态确认
- 增加心跳、输入校验、限流与自动化测试
- 将设备状态迁移到可持久化的共享存储

许可证：`package.json` 中声明为 MIT。

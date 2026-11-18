# BarStory 前后端对接 RESTful API 接口文档

## 一、 全局约定

### 1. 基础路径 (Base URL)
* 前端在运行时通过读取 `public/config.json` 中的 `backendApiUrl` 动态拼接后端绝对路径（例如：`http://192.168.0.101:8080`）。
* 本文档中所有接口路径均以 `/api/...` 开头。

### 2. 认证与鉴权 (Authentication)
* 除 `/api/public/**` 公开接口外，其余所有接口均需在 HTTP Request Header 中携带 JWT Token：
  ```http
  Authorization: Bearer <token>
  ```
* **Token 解析**：后端应从 `Authorization` 请求头中解析出当前登录用户的唯一标识（如 `username` 或 `userId`）。
* **异常处理**：若 Token 缺失、伪造或已过期，后端需返回 **HTTP 状态码 `401 Unauthorized`**，前端响应拦截器捕捉到 `401` 后会自动清空本地缓存并强制跳转至 `/login` 登录页。

### 3. 统一响应格式 (Standard Response)
所有接口返回的数据格式统一为如下 JSON 结构：
```json
{
  "code": 200,          // 业务状态码：200 表示成功，非 200 表示业务异常
  "message": "success", // 提示信息（失败时返回具体的错误原因，前端直接用 ElMessage 弹出）
  "data": { ... }       // 具体的业务数据载荷（Object / Array / String / null）
}
```

---

## 二、 接口总览表

| 所属模块 | 请求方法 | 接口路径 | 功能描述 | 是否需鉴权 |
| :--- | :---: | :--- | :--- | :---: |
| **认证与用户** | `POST` | `/api/public/login` | Casdoor OAuth2 授权码换取系统 JWT Token | 否 |
| **认证与用户** | `GET` | `/api/user/me` | 获取当前登录用户的基本资料 | 是 |
| **认证与用户** | `PUT` | `/api/user/account` | 修改当前用户的账户名、显示昵称或密码 | 是 |
| **认证与用户** | `DELETE` | `/api/user/casdoor` | 注销并删除用户在 Casdoor 中的账号数据 | 是 |
| **认证与用户** | `DELETE` | `/api/user/local` | 注销并删除用户在本地业务数据库中的数据 | 是 |
| **地图与AR探索** | `GET` | `/api/pois` | 获取所有酒吧列表（含当前用户的解锁与探查状态） | 是 |
| **地图与AR探索** | `POST` | `/api/pois/discover` | 批量标记酒吧为“已通过 AR 探查发现（未解锁）” | 是 |
| **地图与AR探索** | `POST` | `/api/pois/{poiId}/unlock` | 用户到达酒吧现场打卡解锁酒吧（预留/扩展） | 是 |
| **酒吧树洞** | `GET` | `/api/tweets` | 查询指定已解锁酒吧下的树洞推文列表 | 是 |
| **酒吧树洞** | `POST` | `/api/tweets` | 在指定已解锁酒吧下发布一条新的树洞推文 | 是 |
| **酒吧树洞** | `POST` | `/api/tweets/{tweetId}/vote` | 对某条树洞推文进行红/蓝阵营表态投票 | 是 |
| **酒吧树洞** | `GET` | `/api/tweets/{tweetId}/comments` | 获取某条树洞推文下的所有评论列表 | 是 |
| **酒吧树洞** | `POST` | `/api/tweets/{tweetId}/comments` | 在某条树洞推文下发表一条匿名评论 | 是 |

---

## 三、 接口详细定义

### 3.1 认证与用户中心模块

#### 1. Casdoor 授权码登录
* **接口路径**：`POST /api/public/login`
* **请求参数 (Body JSON)**：
  ```json
  {
    "code": "84b9d1a0...",
    "state": "BarStory_state"
  }
  ```
* **响应示例 (`200 OK`)**：
  ```json
  {
    "code": 200,
    "message": "登录成功",
    "data": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." // 返回签发的 JWT Token 字符串
  }
  ```

#### 2. 获取当前登录用户信息
* **接口路径**：`GET /api/user/me`
* **响应示例 (`200 OK`)**：
  ```json
  {
    "code": 200,
    "message": "success",
    "data": {
      "id": 10001,
      "username": "zhengxiang",
      "displayName": "夜行者",
      "email": "user@example.com",
      "avatar": "https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png"
    }
  }
  ```

#### 3. 修改账户资料 / 密码
* **接口路径**：`PUT /api/user/account`
* **请求参数 (Body JSON)**：
  ```json
  {
    "newUsername": "zhengxiang_new",
    "newDisplayName": "新昵称",
    "password": "" // 若为空字符串则代表不修改密码
  }
  ```
* **响应示例 (`200 OK`)**：
  ```json
  {
    "code": 200,
    "message": "资料修改成功",
    "data": null
  }
  ```

#### 4. 注销账号
* **接口路径**：`DELETE /api/user/casdoor` 与 `DELETE /api/user/local`
* **说明**：前端注销时会依次调用这两个接口清理远程认证中心与本地业务库数据。
* **响应示例 (`200 OK`)**：
  ```json
  {
    "code": 200,
    "message": "账号已注销",
    "data": null
  }
  ```

---

### 3.2 酒吧地图与 AR 探索模块

#### 1. 获取酒吧列表（含当前用户的解锁与探查状态）
* **接口路径**：`GET /api/pois`
* **业务逻辑**：
  1. 查询系统内所有酒吧基础信息（经纬度、名称）。
  2. 结合当前登录用户的 `username`（从 Token 获取），左连接查询 `user_poi_status` 表。
  3. 返回每个酒吧针对该用户的两种布尔状态：
     * `isUnlocked: true`：已解锁（前端渲染**紫色渐变蜂窝网格** + **紫色霓虹酒杯图标**，可点击查看/发布树洞）。
     * `isUnlocked: false, isDiscovered: true`：未解锁但已通过 AR 探查发现（前端渲染**银灰渐变蜂窝网格** + **灰色加锁酒杯图标**，点击提示需现场解锁）。
     * `isUnlocked: false, isDiscovered: false`：未探明（前端地图隐藏在**透明黑色迷雾**中，不显示图标，等待用户在 AR 模式下扫描发现）。
  * **状态约束**：若 `isUnlocked` 为 `true`，则 `isDiscovered` 必须强制为 `true`。
* **响应示例 (`200 OK`)**：
  ```json
  {
    "code": 200,
    "message": "success",
    "data": [
      {
        "id": 1,
        "name": "津湾霓虹 LiveHouse",
        "longitude": 117.2028,
        "latitude": 39.0705,
        "isUnlocked": true,
        "isDiscovered": true
      },
      {
        "id": 2,
        "name": "海河畔精酿酒馆",
        "longitude": 117.2165,
        "latitude": 39.0619,
        "isUnlocked": true,
        "isDiscovered": true
      },
      {
        "id": 3,
        "name": "五大道复古爵士吧",
        "longitude": 117.1890,
        "latitude": 39.0680,
        "isUnlocked": false,
        "isDiscovered": true
      },
      {
        "id": 4,
        "name": "迷雾地下电子俱乐部",
        "longitude": 117.1860,
        "latitude": 39.0520,
        "isUnlocked": false,
        "isDiscovered": false
      }
    ]
  }
  ```

#### 2. 批量上报 AR 探查发现的新酒吧
* **接口路径**：`POST /api/pois/discover`
* **触发时机**：用户开启 AR 酒吧探索功能，当摄像头视野扫过处于探测距离内（1~5km）且原先为“未探明 (`!isUnlocked && !isDiscovered`)”的酒吧时，前端自动调用该接口。
* **业务逻辑**：将当前用户与传入的 `poiIds` 在 `user_poi_status` 表中插入或更新为 `is_discovered = 1`。
* **请求参数 (Body JSON)**：
  ```json
  {
    "poiIds": [4, 5, 6]
  }
  ```
* **响应示例 (`200 OK`)**：
  ```json
  {
    "code": 200,
    "message": "探查状态同步成功",
    "data": {
      "updatedIds": [4, 5, 6]
    }
  }
  ```

#### 3. 现场打卡解锁酒吧（预留接口）
* **接口路径**：`POST /api/pois/{poiId}/unlock`
* **路径参数**：`poiId` (`Long`, 必填，酒吧 ID)
* **请求参数 (Body JSON)**：
  ```json
  {
    "longitude": 117.1891,
    "latitude": 39.0681
  }
  ```
* **业务逻辑**：校验用户当前经纬度与目标酒吧坐标的距离是否在允许打卡半径内（例如 $\le 200\text{m}$），校验通过后将 `is_unlocked` 和 `is_discovered` 均置为 `1`。
* **响应示例 (`200 OK`)**：
  ```json
  {
    "code": 200,
    "message": "恭喜解锁新酒吧！",
    "data": null
  }
  ```

---

### 3.3 酒吧树洞（推文、投票与评论）模块

#### 1. 查询指定酒吧的树洞推文列表
* **接口路径**：`GET /api/tweets`
* **Query 参数**：
  * `poiId` (`Long`, 必填)：酒吧 ID（例如：`/api/tweets?poiId=1`）。
* **业务逻辑**：
  1. 查询该 `poiId` 下的所有树洞推文，按发布时间倒序排列（`created_at DESC`）。
  2. 关联查询当前登录用户是否已对每条推文进行过红/蓝表态投票，设置 `hasVoted` 字段（`true` / `false`）。
* **响应示例 (`200 OK`)**：
  ```json
  {
    "code": 200,
    "message": "success",
    "data": [
      {
        "id": 101,
        "poiId": 1,
        "authorName": "匿名狐狸",
        "content": "今天天气真好，喝完这杯想去海河边吹吹风。",
        "redCount": 5,
        "blueCount": 2,
        "hasVoted": false,
        "commentCount": 2,
        "createdAt": "2026-11-04 21:30:00"
      },
      {
        "id": 102,
        "poiId": 1,
        "authorName": "伤心小狗",
        "content": "工作太累了，还好这里的精酿够劲。",
        "redCount": 1,
        "blueCount": 8,
        "hasVoted": true,
        "commentCount": 0,
        "createdAt": "2026-11-04 20:15:00"
      }
    ]
  }
  ```

#### 2. 新增（发布）酒吧树洞推文
* **接口路径**：`POST /api/tweets`
* **业务逻辑**：
  * 接收用户投递的新树洞推文。
  * **字段说明**：前端会同时传递 `anonymousName`（用户在个人中心设置的匿名昵称）和 `username`（真实账户名）。后端落库时：
    * 将 `anonymousName` 存入 `author_name` 字段，用于前端公开展示；
    * 将 `username`（建议与 Token 解析出的用户名做一致性校验）存入 `username` 字段，仅用于后台安全审计，不对外暴露。
* **请求参数 (Body JSON)**：
  ```json
  {
    "poiId": 1,
    "content": "今晚驻唱歌手唱的民谣太催泪了，敬青春！",
    "anonymousName": "微醺宇航员",
    "username": "zhengxiang"
  }
  ```
* **响应示例 (`200 OK`)**：
  * 建议在 `data` 中直接返回新建推文的完整实体对象，前端可直接将其插入推文列表顶部：
  ```json
  {
    "code": 200,
    "message": "发布成功",
    "data": {
      "id": 103,
      "poiId": 1,
      "authorName": "微醺宇航员",
      "content": "今晚驻唱歌手唱的民谣太催泪了，敬青春！",
      "redCount": 0,
      "blueCount": 0,
      "hasVoted": false,
      "commentCount": 0,
      "createdAt": "2026-11-04 22:05:12"
    }
  }
  ```

#### 3. 树洞推文红/蓝表态投票
* **接口路径**：`POST /api/tweets/{tweetId}/vote`
* **路径参数**：`tweetId` (`Long`, 必填，树洞推文 ID)
* **请求参数 (Body JSON)**：
  ```json
  {
    "type": "red" // 枚举字符串："red"（红方表态） 或 "blue"（蓝方表态）
  }
  ```
* **业务逻辑**：
  1. 校验当前用户是否已对该 `tweetId` 投过票（数据库唯一索引 `(tweet_id, username)`）。若已投过，返回 `code: 400` 及提示 `"您已表态过该树洞"`。
  2. 若未投过，记录投票明细，并将对应推文的 `red_count` 或 `blue_count` 原子加 `1`。
* **响应示例 (`200 OK`)**：
  ```json
  {
    "code": 200,
    "message": "表态成功",
    "data": null
  }
  ```

#### 4. 查询某条树洞的评论列表
* **接口路径**：`GET /api/tweets/{tweetId}/comments`
* **路径参数**：`tweetId` (`Long`, 必填，树洞推文 ID)
* **业务逻辑**：按时间正序（`created_at ASC`）返回该推文下的所有评论。
* **响应示例 (`200 OK`)**：
  ```json
  {
    "code": 200,
    "message": "success",
    "data": [
      {
        "id": 1001,
        "tweetId": 101,
        "authorName": "吃瓜群众",
        "content": "附议！我也刚从那边散步回来。",
        "createdAt": "2026-11-04 21:35:00"
      },
      {
        "id": 1002,
        "tweetId": 101,
        "authorName": "路人甲",
        "content": "带我一个~",
        "createdAt": "2026-11-04 21:40:00"
      }
    ]
  }
  ```

#### 5. 发表树洞评论
* **接口路径**：`POST /api/tweets/{tweetId}/comments`
* **路径参数**：`tweetId` (`Long`, 必填，树洞推文 ID)
* **请求参数 (Body JSON)**：
  ```json
  {
    "content": "同在二楼卡座，遥敬一杯！",
    "anonymousName": "微醺宇航员",
    "username": "zhengxiang"
  }
  ```
* **业务逻辑**：
  1. 保存评论记录（`author_name` 存 `anonymousName`，`username` 存真实账号）。
  2. 将主表 `bar_tweet` 中对应推文的 `comment_count` 字段加 `1`。
* **响应示例 (`200 OK`)**：
  ```json
  {
    "code": 200,
    "message": "评论成功",
    "data": {
      "id": 1003,
      "tweetId": 101,
      "authorName": "微醺宇航员",
      "content": "同在二楼卡座，遥敬一杯！",
      "createdAt": "2026-11-04 22:10:00"
    }
  }
  ```

---

## 四、 推荐数据库表结构设计 (MySQL 8.0+)

```sql
-- 1. 酒吧基础信息表
CREATE TABLE `bar_poi` (
  `id` BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '酒吧主键ID',
  `name` VARCHAR(100) NOT NULL COMMENT '酒吧名称',
  `longitude` DOUBLE NOT NULL COMMENT '经度 (GCJ-02 高德坐标系)',
  `latitude` DOUBLE NOT NULL COMMENT '纬度 (GCJ-02 高德坐标系)',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='酒吧POI基础表';

-- 2. 用户-酒吧探索与解锁状态表
CREATE TABLE `user_poi_status` (
  `id` BIGINT PRIMARY KEY AUTO_INCREMENT,
  `username` VARCHAR(64) NOT NULL COMMENT '用户账号',
  `poi_id` BIGINT NOT NULL COMMENT '酒吧ID',
  `is_discovered` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否已AR探查发现(0:未探明, 1:已探明灰标)',
  `is_unlocked` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否已解锁(0:未解锁, 1:已解锁紫标)',
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_user_poi` (`username`, `poi_id`),
  INDEX `idx_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户酒吧探索与解锁状态关联表';

-- 3. 酒吧树洞推文表
CREATE TABLE `bar_tweet` (
  `id` BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '推文ID',
  `poi_id` BIGINT NOT NULL COMMENT '所属酒吧ID',
  `username` VARCHAR(64) NOT NULL COMMENT '发布者真实账号(后台审计留档)',
  `author_name` VARCHAR(64) NOT NULL COMMENT '发布时的匿名昵称(前端展示)',
  `content` VARCHAR(500) NOT NULL COMMENT '树洞正文内容',
  `red_count` INT NOT NULL DEFAULT 0 COMMENT '红方票数',
  `blue_count` INT NOT NULL DEFAULT 0 COMMENT '蓝方票数',
  `comment_count` INT NOT NULL DEFAULT 0 COMMENT '评论总数',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '发布时间',
  INDEX `idx_poi_created` (`poi_id`, `created_at` DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='酒吧树洞推文表';

-- 4. 树洞红蓝投票记录表
CREATE TABLE `bar_tweet_vote` (
  `id` BIGINT PRIMARY KEY AUTO_INCREMENT,
  `tweet_id` BIGINT NOT NULL COMMENT '推文ID',
  `username` VARCHAR(64) NOT NULL COMMENT '投票人账号',
  `vote_type` VARCHAR(10) NOT NULL COMMENT '投票类型: red 或 blue',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_tweet_user` (`tweet_id`, `username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='树洞投票表态记录表';

-- 5. 树洞评论表
CREATE TABLE `bar_tweet_comment` (
  `id` BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '评论ID',
  `tweet_id` BIGINT NOT NULL COMMENT '所属推文ID',
  `username` VARCHAR(64) NOT NULL COMMENT '评论者真实账号(后台审计留档)',
  `author_name` VARCHAR(64) NOT NULL COMMENT '评论时的匿名昵称(前端展示)',
  `content` VARCHAR(300) NOT NULL COMMENT '评论内容',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '评论时间',
  INDEX `idx_tweet_created` (`tweet_id`, `created_at` ASC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='树洞评论表';
```
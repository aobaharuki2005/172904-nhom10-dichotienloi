package accounts

import (
	"context"

	"dicho/internal/platform"
	"github.com/jackc/pgx/v5"
)

// groupNotifier phát sự kiện của nhóm tới người liên quan.
type groupNotifier interface {
	MemberJoined(ctx context.Context, tx pgx.Tx, sid, spaceName, leader, user string) error
	MemberRemoved(ctx context.Context, tx pgx.Tx, sid, user string) error
	LeaderTransferred(ctx context.Context, tx pgx.Tx, sid, newLeader string) error
}

// queueGroupNotifier đưa thông báo vào hàng đợi trong cùng giao dịch.
type queueGroupNotifier struct{ db *platform.DB }

func (n queueGroupNotifier) MemberJoined(ctx context.Context, tx pgx.Tx, sid, spaceName, leader, user string) error {
	return n.send(ctx, tx, "join:"+sid+":"+user, map[string]any{"userId": leader, "spaceId": sid, "title": "Thành viên mới", "body": "Một thành viên đã tham gia nhóm " + spaceName, "type": "activity"})
}

func (n queueGroupNotifier) MemberRemoved(ctx context.Context, tx pgx.Tx, sid, user string) error {
	return n.send(ctx, tx, "remove:"+sid+":"+user+":"+platform.ID(), map[string]any{"userId": user, "title": "Bạn đã rời nhóm", "body": "Trưởng nhóm đã xóa bạn khỏi nhóm", "type": "activity"})
}

func (n queueGroupNotifier) LeaderTransferred(ctx context.Context, tx pgx.Tx, sid, newLeader string) error {
	return n.send(ctx, tx, "leader:"+sid+":"+platform.ID(), map[string]any{"userId": newLeader, "spaceId": sid, "title": "Quyền trưởng nhóm", "body": "Bạn đã trở thành trưởng nhóm", "type": "activity"})
}

func (n queueGroupNotifier) send(ctx context.Context, tx pgx.Tx, key string, message map[string]any) error {
	return n.db.Enqueue(ctx, tx, "notification", key, message, n.db.Clock.Now())
}

package planning

import (
	"math"
	"strings"

	"dicho/internal/kernel"
)

// Estimated ingredient cost for one recipe at the requested servings.
// Prices are curated reference retail prices (VND) for a typical Vietnamese
// wet market / supermarket; they are estimates, not live quotes.
type CostEstimate struct {
	Total       int64  `json:"total"`
	PerServing  int64  `json:"perServing"`
	PricedLines int    `json:"pricedLines"`
	TotalLines  int    `json:"totalLines"`
	Source      string `json:"source"`
}

const costSource = "reference-vn-market"

type refPrice struct {
	Amount int64
	Unit   string // kg, l, or piece
}

var referencePrices = map[string]refPrice{
	"bánh mì":        {15000, "piece"},
	"bánh tráng":     {1500, "piece"},
	"bí ngòi":        {35000, "kg"},
	"bí xanh":        {25000, "kg"},
	"bí đỏ":          {25000, "kg"},
	"bông cải trắng": {45000, "kg"},
	"bún":            {30000, "kg"},
	"bơ lạt":         {250000, "kg"},
	"bạch tuộc":      {250000, "kg"},
	"bắp bò":         {280000, "kg"},
	"bắp cải":        {20000, "kg"},
	"bắp non":        {35000, "kg"},
	"bột cà ri":      {200000, "kg"},
	"bột gạo":        {30000, "kg"},
	"chanh":          {2000, "piece"},
	"chuối":          {3000, "piece"},
	"chả cá":         {180000, "kg"},
	"chả lụa":        {180000, "kg"},
	"cua":            {250000, "kg"},
	"cà chua":        {30000, "kg"},
	"cà pháo":        {40000, "kg"},
	"cà rốt":         {25000, "kg"},
	"cà tím":         {30000, "kg"},
	"cá basa":        {70000, "kg"},
	"cá chẽm":        {180000, "kg"},
	"cá cơm":         {80000, "kg"},
	"cá diêu hồng":   {100000, "kg"},
	"cá hồi":         {350000, "kg"},
	"cá lóc":         {120000, "kg"},
	"cá ngừ":         {200000, "kg"},
	"cá nục":         {90000, "kg"},
	"cá rô đồng":     {120000, "kg"},
	"cá thu":         {220000, "kg"},
	"cá trắm":        {100000, "kg"},
	"cánh gà":        {120000, "kg"},
	"cải thìa":       {30000, "kg"},
	"cải xoong":      {40000, "kg"},
	"cần tây":        {45000, "kg"},
	"củ sen":         {60000, "kg"},
	"dâu tây":        {120000, "kg"},
	"dầu mè":         {120000, "l"},
	"dầu ăn":         {60000, "l"},
	"dưa hấu":        {20000, "kg"},
	"dưa leo":        {20000, "kg"},
	"dứa":            {25000, "kg"},
	"dừa":            {35000, "kg"},
	"gan heo":        {120000, "kg"},
	"giá đỗ":         {25000, "kg"},
	"giấm":           {30000, "l"},
	"gạo":            {25000, "kg"},
	"gạo nếp":        {35000, "kg"},
	"gừng":           {60000, "kg"},
	"hoa hồi":        {200000, "kg"},
	"hành lá":        {8000, "piece"},
	"hành tây":       {30000, "kg"},
	"hành tím":       {45000, "kg"},
	"hàu":            {120000, "kg"},
	"húng lủi":       {40000, "kg"},
	"hạt mè":         {160000, "kg"},
	"hạt sen":        {220000, "kg"},
	"hẹ":             {40000, "kg"},
	"kem tươi":       {90000, "l"},
	"khoai lang":     {25000, "kg"},
	"khoai môn":      {40000, "kg"},
	"khoai tây":      {30000, "kg"},
	"khoai từ":       {45000, "kg"},
	"kinh giới":      {40000, "kg"},
	"kiwi":           {120000, "kg"},
	"lê":             {70000, "kg"},
	"lươn":           {200000, "kg"},
	"lạc":            {70000, "kg"},
	"me":             {60000, "kg"},
	"miến":           {60000, "kg"},
	"muối":           {10000, "kg"},
	"mãng cầu":       {70000, "kg"},
	"mì gói":         {5000, "piece"},
	"mù tạt":         {300000, "kg"},
	"măng tây":       {120000, "kg"},
	"măng tươi":      {40000, "kg"},
	"mướp hương":     {25000, "kg"},
	"mướp đắng":      {30000, "kg"},
	"mật ong":        {250000, "l"},
	"mực":            {220000, "kg"},
	"nghêu":          {70000, "kg"},
	"nghệ":           {60000, "kg"},
	"nho":            {120000, "kg"},
	"nhãn":           {70000, "kg"},
	"nui":            {35000, "kg"},
	"nước mắm":       {60000, "l"},
	"nấm bào ngư":    {80000, "kg"},
	"nấm hương":      {200000, "kg"},
	"nấm đùi gà":     {90000, "kg"},
	"phô mai":        {250000, "kg"},
	"quế":            {160000, "kg"},
	"rau chân vịt":   {50000, "kg"},
	"rau cải":        {25000, "kg"},
	"rau dền":        {25000, "kg"},
	"rau muống":      {8000, "piece"},
	"rau má":         {40000, "kg"},
	"rau mồng tơi":   {8000, "piece"},
	"rau ngót":       {30000, "kg"},
	"rau răm":        {40000, "kg"},
	"riềng":          {50000, "kg"},
	"sa tế":          {150000, "kg"},
	"su su":          {20000, "kg"},
	"sò huyết":       {80000, "kg"},
	"sò điệp":        {200000, "kg"},
	"sườn heo":       {150000, "kg"},
	"sả":             {30000, "kg"},
	"sầu riêng":      {160000, "kg"},
	"sốt bbq":        {120000, "l"},
	"sữa chua":       {8000, "piece"},
	"sữa tươi":       {8000, "piece"},
	"thịt ba chỉ":    {150000, "kg"},
	"thịt cừu":       {350000, "kg"},
	"thịt vai":       {130000, "kg"},
	"thịt vịt":       {120000, "kg"},
	"thịt xay":       {150000, "kg"},
	"thịt xông khói": {220000, "kg"},
	"tiêu":           {250000, "kg"},
	"trứng gà":       {4000, "piece"},
	"trứng muối":     {8000, "piece"},
	"tàu hũ ky":      {180000, "kg"},
	"táo":            {70000, "kg"},
	"tía tô":         {40000, "kg"},
	"tôm":            {250000, "kg"},
	"tôm hùm":        {900000, "kg"},
	"tỏi":            {60000, "kg"},
	"tỏi tây":        {50000, "kg"},
	"việt quất":      {250000, "kg"},
	"xoài":           {50000, "kg"},
	"xà lách":        {40000, "kg"},
	"yến mạch":       {80000, "kg"},
	"đinh hương":     {250000, "kg"},
	"đùi gà":         {110000, "kg"},
	"đường":          {22000, "kg"},
	"đậu hà lan":     {80000, "kg"},
	"đậu bắp":        {40000, "kg"},
	"đậu gà":         {60000, "kg"},
	"đậu lăng":       {60000, "kg"},
	"đậu nành":       {40000, "kg"},
	"đậu phụ":        {8000, "piece"},
	"đậu que":        {30000, "kg"},
	"đậu trắng":      {60000, "kg"},
	"đậu xanh":       {60000, "kg"},
	"đậu đen":        {50000, "kg"},
	"đậu đũa":        {30000, "kg"},
	"ếch":            {150000, "kg"},
	"ớt":             {60000, "kg"},
	"ớt bột":         {250000, "kg"},
}

type costLine struct {
	Name         string
	Dimension    string
	BaseQuantity float64
}

func normalizeFoodName(name string) string {
	return strings.ToLower(strings.Join(strings.Fields(name), " "))
}

func pricePerBaseUnit(name, dimension string) (float64, bool) {
	price, ok := referencePrices[normalizeFoodName(name)]
	if !ok {
		return 0, false
	}
	switch {
	case dimension == "mass" && price.Unit == "kg":
		return float64(price.Amount) / 1000, true
	case dimension == "volume" && price.Unit == "l":
		return float64(price.Amount) / 1000, true
	case dimension == "count" && price.Unit == "piece":
		return float64(price.Amount), true
	}
	return 0, false
}

func estimateCost(lines []costLine, servings int) *CostEstimate {
	if len(lines) == 0 || servings < 1 {
		return nil
	}
	var total float64
	priced := 0
	for _, line := range lines {
		if line.BaseQuantity <= 0 {
			continue
		}
		price, ok := pricePerBaseUnit(line.Name, line.Dimension)
		if !ok {
			continue
		}
		total += line.BaseQuantity * price
		priced++
	}
	if priced == 0 || total <= 0 {
		return nil
	}
	return &CostEstimate{
		Total:       int64(math.Round(total)),
		PerServing:  int64(math.Round(total / float64(servings))),
		PricedLines: priced,
		TotalLines:  len(lines),
		Source:      costSource,
	}
}

func baseQuantity(q kernel.Quantity, unitFactor float64) float64 {
	return float64(q) / float64(kernel.Scale) * unitFactor
}

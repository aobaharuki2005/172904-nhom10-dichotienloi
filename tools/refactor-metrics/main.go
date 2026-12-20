// Command refactor-metrics đo chỉ số thiết kế (độ phức tạp, kích thước, trộn tầng,
// coupling) của package Go, sinh sơ đồ lớp PlantUML và so sánh hai lần đo.
// Chỉ dùng thư viện chuẩn, không cần cài thêm gì.
//
//	go run . measure -label before -out before.json -md before.md ../../backend/internal/modules/inventory ...
//	go run . uml -out inventory.puml ../../backend/internal/modules/inventory
//	go run . compare before.json after.json > COMPARISON.md
package main

import (
	"flag"
	"fmt"
	"os"
)

func main() {
	if len(os.Args) < 2 {
		usage()
	}
	var err error
	switch os.Args[1] {
	case "measure":
		err = runMeasure(os.Args[2:])
	case "uml":
		err = runUML(os.Args[2:])
	case "compare":
		err = runCompare(os.Args[2:])
	default:
		usage()
	}
	if err != nil {
		fmt.Fprintln(os.Stderr, "lỗi:", err)
		os.Exit(1)
	}
}

func usage() {
	fmt.Fprintln(os.Stderr, `cách dùng:
  refactor-metrics measure [-label L] [-out file.json] [-md file.md] <thư mục package>[::regex tên file]...
  refactor-metrics uml [-out file.puml] [-title T] [-maxmethods N] <thư mục package>
  refactor-metrics compare <before.json> <after.json>`)
	os.Exit(2)
}

func newFlags(name string) *flag.FlagSet {
	return flag.NewFlagSet(name, flag.ExitOnError)
}

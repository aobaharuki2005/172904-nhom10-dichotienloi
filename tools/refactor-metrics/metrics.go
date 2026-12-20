package main

import (
	"encoding/json"
	"fmt"
	"go/ast"
	"go/parser"
	"go/token"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"time"
)

type FuncMetric struct {
	Name         string `json:"name"`
	Receiver     string `json:"receiver,omitempty"`
	File         string `json:"file"`
	Line         int    `json:"line"`
	Lines        int    `json:"lines"`
	Complexity   int    `json:"complexity"`
	MaxNesting   int    `json:"maxNesting"`
	Params       int    `json:"params"`
	BoolParams   int    `json:"boolParams"`
	UsesHTTP     bool   `json:"usesHttp"`
	UsesSQL      bool   `json:"usesSql"`
	RequestStamp bool   `json:"requestStamp"`
}

func (f FuncMetric) FullName() string {
	if f.Receiver != "" {
		return f.Receiver + "." + f.Name
	}
	return f.Name
}

type TypeMetric struct {
	Name    string `json:"name"`
	Kind    string `json:"kind"`
	Fields  int    `json:"fields"`
	Methods int    `json:"methods"`
	File    string `json:"file"`
}

type FileMetric struct {
	Name    string `json:"name"`
	Lines   int    `json:"lines"`
	Imports int    `json:"imports"`
	HTTP    bool   `json:"http"`
	SQL     bool   `json:"sql"`
}

type PackageMetric struct {
	Key               string       `json:"key"`
	Dir               string       `json:"dir"`
	Files             int          `json:"files"`
	LOC               int          `json:"loc"`
	Funcs             int          `json:"funcs"`
	Structs           int          `json:"structs"`
	Interfaces        int          `json:"interfaces"`
	AvgComplexity     float64      `json:"avgComplexity"`
	MaxComplexity     int          `json:"maxComplexity"`
	FuncsCCOver10     int          `json:"funcsComplexityOver10"`
	AvgFuncLines      float64      `json:"avgFuncLines"`
	MaxFuncLines      int          `json:"maxFuncLines"`
	FuncsOver50Lines  int          `json:"funcsOver50Lines"`
	MaxFileLines      int          `json:"maxFileLines"`
	MaxNesting        int          `json:"maxNesting"`
	HTTPFuncs         int          `json:"httpFuncs"`
	SQLFuncs          int          `json:"sqlFuncs"`
	LayerMixingFuncs  int          `json:"layerMixingFuncs"`
	FilesHTTPAndSQL   int          `json:"filesHttpAndSql"`
	RequestStampFuncs int          `json:"requestStampFuncs"`
	BoolParamFuncs    int          `json:"boolParamFuncs"`
	MaxMethodsPerType int          `json:"maxMethodsPerType"`
	TopType           string       `json:"topType"`
	ImportList        []string     `json:"imports"`
	FuncList          []FuncMetric `json:"funcList"`
	TypeList          []TypeMetric `json:"typeList"`
	FileList          []FileMetric `json:"fileList"`
}

type Report struct {
	Label       string          `json:"label"`
	GitSHA      string          `json:"gitSha,omitempty"`
	GeneratedAt string          `json:"generatedAt"`
	Packages    []PackageMetric `json:"packages"`
}

var sqlLiteral = regexp.MustCompile(`(?i)\b(SELECT\s|INSERT\s+INTO|UPDATE\s+[a-z_."]+\s+SET|DELETE\s+FROM)`)
var sqlCalls = map[string]bool{"Exec": true, "QueryRow": true, "Query": true, "SendBatch": true, "CopyFrom": true}

func runMeasure(args []string) error {
	fs := newFlags("measure")
	label := fs.String("label", "measure", "nhãn lần đo (before/after)")
	sha := fs.String("sha", "", "git SHA của lần đo")
	out := fs.String("out", "", "ghi JSON vào file")
	md := fs.String("md", "", "ghi tóm tắt Markdown vào file")
	_ = fs.Parse(args)
	if fs.NArg() == 0 {
		return fmt.Errorf("cần ít nhất một thư mục package")
	}
	rep := Report{Label: *label, GitSHA: *sha, GeneratedAt: time.Now().Format(time.RFC3339)}
	for _, arg := range fs.Args() {
		dir, pattern, _ := strings.Cut(arg, "::")
		var re *regexp.Regexp
		if pattern != "" {
			var err error
			if re, err = regexp.Compile(pattern); err != nil {
				return err
			}
		}
		pm, err := measurePackage(dir, re)
		if err != nil {
			return err
		}
		rep.Packages = append(rep.Packages, pm)
	}
	if *out != "" {
		b, _ := json.MarshalIndent(rep, "", "  ")
		if err := os.WriteFile(*out, b, 0o644); err != nil {
			return err
		}
	}
	text := renderReport(rep)
	if *md != "" {
		return os.WriteFile(*md, []byte(text), 0o644)
	}
	fmt.Print(text)
	return nil
}

func sourceFiles(dir string) ([]string, error) {
	entries, err := os.ReadDir(dir)
	if err != nil {
		return nil, err
	}
	var files []string
	for _, e := range entries {
		n := e.Name()
		if e.IsDir() || !strings.HasSuffix(n, ".go") || strings.HasSuffix(n, "_test.go") {
			continue
		}
		files = append(files, filepath.Join(dir, n))
	}
	sort.Strings(files)
	return files, nil
}

// measurePackage đo các file không phải test trong dir; nếu fileRe khác nil thì
// chỉ đo các file có tên khớp (ví dụ chỉ phần quản lý nhóm của accounts).
func measurePackage(dir string, fileRe *regexp.Regexp) (PackageMetric, error) {
	pm := PackageMetric{Key: filepath.Base(filepath.Clean(dir)), Dir: filepath.ToSlash(dir)}
	all, err := sourceFiles(dir)
	if err != nil {
		return pm, err
	}
	files := all
	if fileRe != nil {
		pm.Key += " [" + fileRe.String() + "]"
		files = nil
		for _, f := range all {
			if fileRe.MatchString(filepath.Base(f)) {
				files = append(files, f)
			}
		}
		if len(files) == 0 {
			return pm, fmt.Errorf("không có file nào trong %s khớp %q", dir, fileRe)
		}
	}
	fset := token.NewFileSet()
	imports := map[string]bool{}
	methods := map[string]int{}
	typeIndex := map[string]int{}
	for _, path := range files {
		src, err := os.ReadFile(path)
		if err != nil {
			return pm, err
		}
		f, err := parser.ParseFile(fset, path, src, parser.ParseComments)
		if err != nil {
			return pm, err
		}
		base := filepath.Base(path)
		fm := FileMetric{Name: base, Lines: countLines(string(src)), Imports: len(f.Imports)}
		for _, im := range f.Imports {
			imports[strings.Trim(im.Path.Value, `"`)] = true
		}
		for _, decl := range f.Decls {
			switch d := decl.(type) {
			case *ast.GenDecl:
				for _, spec := range d.Specs {
					ts, ok := spec.(*ast.TypeSpec)
					if !ok {
						continue
					}
					tm := TypeMetric{Name: ts.Name.Name, Kind: "named", File: base}
					switch t := ts.Type.(type) {
					case *ast.StructType:
						tm.Kind = "struct"
						tm.Fields = len(t.Fields.List)
						pm.Structs++
					case *ast.InterfaceType:
						tm.Kind = "interface"
						tm.Methods = len(t.Methods.List)
						pm.Interfaces++
					}
					typeIndex[tm.Name] = len(pm.TypeList)
					pm.TypeList = append(pm.TypeList, tm)
				}
			case *ast.FuncDecl:
				fn := measureFunc(fset, d, base)
				if fn.Receiver != "" {
					methods[fn.Receiver]++
				}
				fm.HTTP = fm.HTTP || fn.UsesHTTP
				fm.SQL = fm.SQL || fn.UsesSQL
				pm.FuncList = append(pm.FuncList, fn)
			}
		}
		pm.Files++
		pm.LOC += fm.Lines
		if fm.Lines > pm.MaxFileLines {
			pm.MaxFileLines = fm.Lines
		}
		if fm.HTTP && fm.SQL {
			pm.FilesHTTPAndSQL++
		}
		pm.FileList = append(pm.FileList, fm)
	}
	for name, n := range methods {
		if i, ok := typeIndex[name]; ok && pm.TypeList[i].Kind != "interface" {
			pm.TypeList[i].Methods = n
		}
		if n > pm.MaxMethodsPerType || (n == pm.MaxMethodsPerType && name < pm.TopType) {
			pm.MaxMethodsPerType, pm.TopType = n, name
		}
	}
	totalCC, totalLines := 0, 0
	for _, fn := range pm.FuncList {
		pm.Funcs++
		totalCC += fn.Complexity
		totalLines += fn.Lines
		pm.MaxComplexity = max(pm.MaxComplexity, fn.Complexity)
		pm.MaxFuncLines = max(pm.MaxFuncLines, fn.Lines)
		pm.MaxNesting = max(pm.MaxNesting, fn.MaxNesting)
		if fn.Complexity > 10 {
			pm.FuncsCCOver10++
		}
		if fn.Lines > 50 {
			pm.FuncsOver50Lines++
		}
		if fn.UsesHTTP {
			pm.HTTPFuncs++
		}
		if fn.UsesSQL {
			pm.SQLFuncs++
		}
		if fn.UsesHTTP && fn.UsesSQL {
			pm.LayerMixingFuncs++
		}
		if fn.RequestStamp {
			pm.RequestStampFuncs++
		}
		if fn.BoolParams > 0 {
			pm.BoolParamFuncs++
		}
	}
	if pm.Funcs > 0 {
		pm.AvgComplexity = round2(float64(totalCC) / float64(pm.Funcs))
		pm.AvgFuncLines = round2(float64(totalLines) / float64(pm.Funcs))
	}
	for k := range imports {
		pm.ImportList = append(pm.ImportList, k)
	}
	sort.Strings(pm.ImportList)
	return pm, nil
}

func countLines(src string) int {
	n := 0
	for _, line := range strings.Split(src, "\n") {
		t := strings.TrimSpace(line)
		if t != "" && !strings.HasPrefix(t, "//") {
			n++
		}
	}
	return n
}

func receiverName(d *ast.FuncDecl) string {
	if d.Recv == nil || len(d.Recv.List) == 0 {
		return ""
	}
	return baseTypeName(d.Recv.List[0].Type)
}

func baseTypeName(e ast.Expr) string {
	switch t := e.(type) {
	case *ast.StarExpr:
		return baseTypeName(t.X)
	case *ast.Ident:
		return t.Name
	case *ast.IndexExpr:
		return baseTypeName(t.X)
	case *ast.IndexListExpr:
		return baseTypeName(t.X)
	case *ast.SelectorExpr:
		return exprString(t.X) + "." + t.Sel.Name
	}
	return ""
}

func exprString(e ast.Expr) string {
	switch t := e.(type) {
	case *ast.Ident:
		return t.Name
	case *ast.StarExpr:
		return "*" + exprString(t.X)
	case *ast.SelectorExpr:
		return exprString(t.X) + "." + t.Sel.Name
	case *ast.ArrayType:
		return "[]" + exprString(t.Elt)
	case *ast.MapType:
		return "map[" + exprString(t.Key) + "]" + exprString(t.Value)
	case *ast.FuncType:
		return "func(...)"
	case *ast.InterfaceType:
		return "interface{}"
	case *ast.StructType:
		return "struct{...}"
	case *ast.Ellipsis:
		return "..." + exprString(t.Elt)
	case *ast.IndexExpr:
		return exprString(t.X) + "[" + exprString(t.Index) + "]"
	case *ast.ChanType:
		return "chan " + exprString(t.Value)
	}
	return "?"
}

func measureFunc(fset *token.FileSet, d *ast.FuncDecl, file string) FuncMetric {
	start, end := fset.Position(d.Pos()), fset.Position(d.End())
	fn := FuncMetric{Name: d.Name.Name, Receiver: receiverName(d), File: file, Line: start.Line, Lines: end.Line - start.Line + 1, Complexity: 1}
	hasReq, hasWriter := false, false
	if d.Type.Params != nil {
		for _, p := range d.Type.Params.List {
			n := len(p.Names)
			if n == 0 {
				n = 1
			}
			fn.Params += n
			ts := exprString(p.Type)
			if ts == "bool" {
				fn.BoolParams += n
			}
			if ts == "*http.Request" {
				hasReq = true
			}
			if ts == "http.ResponseWriter" {
				hasWriter = true
			}
		}
	}
	fn.UsesHTTP = hasReq || hasWriter
	fn.RequestStamp = hasReq && !hasWriter
	if d.Body == nil {
		return fn
	}
	var stack []ast.Node
	ast.Inspect(d.Body, func(n ast.Node) bool {
		if n == nil {
			stack = stack[:len(stack)-1]
			return true
		}
		stack = append(stack, n)
		switch x := n.(type) {
		case *ast.IfStmt, *ast.ForStmt, *ast.RangeStmt:
			fn.Complexity++
		case *ast.CaseClause:
			if x.List != nil {
				fn.Complexity++
			}
		case *ast.CommClause:
			if x.Comm != nil {
				fn.Complexity++
			}
		case *ast.BinaryExpr:
			if x.Op == token.LAND || x.Op == token.LOR {
				fn.Complexity++
			}
		case *ast.SelectorExpr:
			if id, ok := x.X.(*ast.Ident); ok && id.Name == "platform" && (x.Sel.Name == "Write" || x.Sel.Name == "Decode") {
				fn.UsesHTTP = true
			}
			if id, ok := x.X.(*ast.Ident); ok && id.Name == "http" {
				fn.UsesHTTP = true
			}
		case *ast.CallExpr:
			if sel, ok := x.Fun.(*ast.SelectorExpr); ok && sqlCalls[sel.Sel.Name] {
				fn.UsesSQL = true
			}
		case *ast.BasicLit:
			if x.Kind == token.STRING && sqlLiteral.MatchString(x.Value) {
				fn.UsesSQL = true
			}
		}
		depth := 0
		for _, s := range stack {
			switch s.(type) {
			case *ast.IfStmt, *ast.ForStmt, *ast.RangeStmt, *ast.SwitchStmt, *ast.TypeSwitchStmt, *ast.SelectStmt:
				depth++
			}
		}
		fn.MaxNesting = max(fn.MaxNesting, depth)
		return true
	})
	return fn
}

func round2(v float64) float64 { return float64(int(v*100+0.5)) / 100 }

func renderReport(rep Report) string {
	var b strings.Builder
	fmt.Fprintf(&b, "# Chỉ số thiết kế — %s\n\n", rep.Label)
	if rep.GitSHA != "" {
		fmt.Fprintf(&b, "Commit: `%s` · ", rep.GitSHA)
	}
	fmt.Fprintf(&b, "Thời điểm đo: %s\n\n", rep.GeneratedAt)
	for _, p := range rep.Packages {
		fmt.Fprintf(&b, "## Package `%s`\n\n", p.Key)
		b.WriteString("| Chỉ số | Giá trị |\n|---|---|\n")
		for _, row := range metricRows(p) {
			fmt.Fprintf(&b, "| %s | %s |\n", row.label, fmtNum(row.value))
		}
		fmt.Fprintf(&b, "| Kiểu có nhiều method nhất | `%s` |\n\n", p.TopType)

		b.WriteString("**10 hàm phức tạp nhất**\n\n| Hàm | File | CC | Dòng | Lồng | HTTP | SQL |\n|---|---|---|---|---|---|---|\n")
		funcs := append([]FuncMetric(nil), p.FuncList...)
		sort.Slice(funcs, func(i, j int) bool {
			if funcs[i].Complexity == funcs[j].Complexity {
				return funcs[i].Lines > funcs[j].Lines
			}
			return funcs[i].Complexity > funcs[j].Complexity
		})
		for i := 0; i < len(funcs) && i < 10; i++ {
			f := funcs[i]
			fmt.Fprintf(&b, "| `%s` | %s:%d | %d | %d | %d | %s | %s |\n", f.FullName(), f.File, f.Line, f.Complexity, f.Lines, f.MaxNesting, yes(f.UsesHTTP), yes(f.UsesSQL))
		}
		b.WriteString("\n**Kiểu (struct/interface) và số method**\n\n| Kiểu | Loại | Field | Method | File |\n|---|---|---|---|---|\n")
		types := append([]TypeMetric(nil), p.TypeList...)
		sort.Slice(types, func(i, j int) bool {
			if types[i].Methods == types[j].Methods {
				return types[i].Name < types[j].Name
			}
			return types[i].Methods > types[j].Methods
		})
		for _, t := range types {
			fmt.Fprintf(&b, "| `%s` | %s | %d | %d | %s |\n", t.Name, t.Kind, t.Fields, t.Methods, t.File)
		}
		mixed := []string{}
		for _, f := range p.FuncList {
			if f.UsesHTTP && f.UsesSQL {
				mixed = append(mixed, "`"+f.FullName()+"`")
			}
		}
		fmt.Fprintf(&b, "\n**Hàm trộn tầng (vừa HTTP vừa SQL):** %d — %s\n\n", len(mixed), strings.Join(mixed, ", "))
	}
	return b.String()
}

type row struct {
	key, label  string
	value       float64
	lowerBetter bool
}

func metricRows(p PackageMetric) []row {
	return []row{
		{"files", "Số file (không tính test)", float64(p.Files), false},
		{"loc", "Số dòng code (không rỗng, không comment)", float64(p.LOC), false},
		{"maxFileLines", "File dài nhất (dòng)", float64(p.MaxFileLines), true},
		{"funcs", "Số hàm/method", float64(p.Funcs), false},
		{"structs", "Số struct", float64(p.Structs), false},
		{"interfaces", "Số interface (trừu tượng hóa, DIP)", float64(p.Interfaces), false},
		{"avgComplexity", "Độ phức tạp vòng (CC) trung bình", p.AvgComplexity, true},
		{"maxComplexity", "CC lớn nhất", float64(p.MaxComplexity), true},
		{"funcsComplexityOver10", "Số hàm có CC > 10", float64(p.FuncsCCOver10), true},
		{"avgFuncLines", "Độ dài hàm trung bình (dòng)", p.AvgFuncLines, true},
		{"maxFuncLines", "Hàm dài nhất (dòng)", float64(p.MaxFuncLines), true},
		{"funcsOver50Lines", "Số hàm dài > 50 dòng", float64(p.FuncsOver50Lines), true},
		{"maxNesting", "Độ lồng điều khiển sâu nhất", float64(p.MaxNesting), true},
		{"layerMixingFuncs", "Hàm trộn tầng (HTTP + SQL trong cùng hàm)", float64(p.LayerMixingFuncs), true},
		{"filesHttpAndSql", "File chứa cả HTTP và SQL", float64(p.FilesHTTPAndSQL), true},
		{"requestStampFuncs", "Hàm phụ nhận cả *http.Request (stamp coupling)", float64(p.RequestStampFuncs), true},
		{"boolParamFuncs", "Hàm có tham số bool (dấu hiệu control coupling)", float64(p.BoolParamFuncs), true},
		{"maxMethodsPerType", "Số method của kiểu lớn nhất (God class)", float64(p.MaxMethodsPerType), true},
		{"imports", "Số package import (efferent coupling)", float64(len(p.ImportList)), true},
	}
}

func fmtNum(v float64) string {
	if v == float64(int(v)) {
		return fmt.Sprintf("%d", int(v))
	}
	return fmt.Sprintf("%.2f", v)
}

func yes(b bool) string {
	if b {
		return "✓"
	}
	return ""
}

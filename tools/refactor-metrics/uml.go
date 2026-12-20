package main

import (
	"fmt"
	"go/ast"
	"go/parser"
	"go/token"
	"os"
	"regexp"
	"sort"
	"strings"
)

type umlType struct {
	name      string
	kind      string
	fields    []string
	fieldRefs []string
	ifaceMeth []string
	methods   []string
}

func runUML(args []string) error {
	fs := newFlags("uml")
	out := fs.String("out", "", "ghi PlantUML vào file")
	title := fs.String("title", "", "tiêu đề sơ đồ")
	maxMethods := fs.Int("maxmethods", 20, "số method tối đa hiển thị mỗi lớp")
	only := fs.String("types", "", "regex tên kiểu cần vẽ (mặc định: tất cả)")
	_ = fs.Parse(args)
	if fs.NArg() != 1 {
		return fmt.Errorf("cần đúng một thư mục package")
	}
	var filter *regexp.Regexp
	if *only != "" {
		var err error
		if filter, err = regexp.Compile(*only); err != nil {
			return err
		}
	}
	text, err := buildUML(fs.Arg(0), *title, *maxMethods, filter)
	if err != nil {
		return err
	}
	if *out != "" {
		return os.WriteFile(*out, []byte(text), 0o644)
	}
	fmt.Print(text)
	return nil
}

func buildUML(dir, title string, maxMethods int, filter *regexp.Regexp) (string, error) {
	files, err := sourceFiles(dir)
	if err != nil {
		return "", err
	}
	fset := token.NewFileSet()
	types := map[string]*umlType{}
	var order []string
	get := func(n string) *umlType {
		if t, ok := types[n]; ok {
			return t
		}
		t := &umlType{name: n, kind: "named"}
		types[n] = t
		order = append(order, n)
		return t
	}
	pkgName := ""
	for _, path := range files {
		f, err := parser.ParseFile(fset, path, nil, 0)
		if err != nil {
			return "", err
		}
		pkgName = f.Name.Name
		for _, decl := range f.Decls {
			switch d := decl.(type) {
			case *ast.GenDecl:
				for _, spec := range d.Specs {
					ts, ok := spec.(*ast.TypeSpec)
					if !ok {
						continue
					}
					t := get(ts.Name.Name)
					switch st := ts.Type.(type) {
					case *ast.StructType:
						t.kind = "struct"
						for _, fl := range st.Fields.List {
							typ := exprString(fl.Type)
							names := []string{}
							for _, n := range fl.Names {
								names = append(names, n.Name)
							}
							if len(names) == 0 {
								names = []string{"«embedded»"}
							}
							for _, n := range names {
								t.fields = append(t.fields, visibility(n)+n+" : "+typ)
							}
							t.fieldRefs = append(t.fieldRefs, refNames(fl.Type)...)
						}
					case *ast.InterfaceType:
						t.kind = "interface"
						for _, m := range st.Methods.List {
							for _, n := range m.Names {
								t.ifaceMeth = append(t.ifaceMeth, n.Name)
							}
						}
					default:
						t.kind = "named:" + exprString(ts.Type)
					}
				}
			case *ast.FuncDecl:
				recv := receiverName(d)
				if recv == "" || strings.Contains(recv, ".") {
					continue
				}
				get(recv).methods = append(get(recv).methods, visibility(d.Name.Name)+d.Name.Name+"()")
			}
		}
	}
	keep := func(n string) bool {
		t, ok := types[n]
		return ok && (filter == nil || filter.MatchString(n)) && t.kind != "named:func(...)"
	}
	var b strings.Builder
	b.WriteString("@startuml\n")
	if title != "" {
		fmt.Fprintf(&b, "title %s\n", title)
	}
	b.WriteString("skinparam classAttributeIconSize 0\nskinparam shadowing false\nhide empty members\n")
	fmt.Fprintf(&b, "package %s {\n", pkgName)
	for _, n := range order {
		if !keep(n) {
			continue
		}
		t := types[n]
		switch {
		case t.kind == "interface":
			fmt.Fprintf(&b, "  interface %s {\n", n)
			for _, m := range t.ifaceMeth {
				fmt.Fprintf(&b, "    +%s()\n", m)
			}
		case t.kind == "struct":
			fmt.Fprintf(&b, "  class %s {\n", n)
			for _, f := range t.fields {
				fmt.Fprintf(&b, "    %s\n", f)
			}
		default:
			stereo := strings.NewReplacer("[", "(", "]", ")", "<", "(", ">", ")").Replace(strings.TrimPrefix(t.kind, "named:"))
			fmt.Fprintf(&b, "  class %s <<%s>> {\n", n, stereo)
		}
		if t.kind != "interface" {
			sort.Strings(t.methods)
			if len(t.methods) > 0 {
				b.WriteString("    --\n")
			}
			for i, m := range t.methods {
				if i == maxMethods {
					fmt.Fprintf(&b, "    .. +%d method nữa (tổng %d) ..\n", len(t.methods)-maxMethods, len(t.methods))
					break
				}
				fmt.Fprintf(&b, "    %s\n", m)
			}
		}
		b.WriteString("  }\n")
	}
	b.WriteString("}\n")
	for _, n := range order {
		if !keep(n) {
			continue
		}
		t := types[n]
		seen := map[string]bool{}
		for _, ref := range t.fieldRefs {
			if ref != n && keep(ref) && !seen[ref] {
				seen[ref] = true
				fmt.Fprintf(&b, "%s --> %s\n", n, ref)
			}
		}
		if t.kind == "interface" || len(t.methods) == 0 {
			continue
		}
		have := map[string]bool{}
		for _, m := range t.methods {
			have[strings.TrimSuffix(strings.TrimLeft(m, "+-"), "()")] = true
		}
		for _, in := range order {
			it := types[in]
			if it.kind != "interface" || !keep(in) || len(it.ifaceMeth) == 0 {
				continue
			}
			all := true
			for _, m := range it.ifaceMeth {
				all = all && have[m]
			}
			if all {
				fmt.Fprintf(&b, "%s ..|> %s\n", n, in)
			}
		}
	}
	b.WriteString("@enduml\n")
	return b.String(), nil
}

func visibility(name string) string {
	if name == "" || name == "«embedded»" {
		return ""
	}
	if ast.IsExported(name) {
		return "+"
	}
	return "-"
}

func refNames(e ast.Expr) []string {
	switch t := e.(type) {
	case *ast.Ident:
		return []string{t.Name}
	case *ast.StarExpr:
		return refNames(t.X)
	case *ast.ArrayType:
		return refNames(t.Elt)
	case *ast.MapType:
		return append(refNames(t.Key), refNames(t.Value)...)
	}
	return nil
}

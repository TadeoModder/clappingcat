
//! Valida db/openings.txt y genera la base de aperturas del sitio.
use std::fs;

fn is_move(m: &str) -> bool {
    let b = m.as_bytes();
    b.len() == 4 && b.chunks(2).all(|s| (b'a'..=b'h').contains(&s[0]) && (b'1'..=b'8').contains(&s[1]))
}

fn main() {
    let text = fs::read_to_string("db/openings.txt").expect("falta db/openings.txt");
    let mut rows = Vec::new();
    for (n, line) in text.lines().enumerate().filter(|(_, l)| !l.trim().is_empty()) {
        let (name, moves) = line.split_once(':').unwrap_or_else(|| panic!("línea {} sin ':'", n + 1));
        let moves: Vec<&str> = moves.split_whitespace().collect();
        assert!(!moves.is_empty() && moves.iter().all(|m| is_move(m)), "jugada no válida en la línea {}", n + 1);
        assert!(!name.contains('"') && !name.contains('\\'), "nombre no válido en la línea {}", n + 1);
        rows.push(format!("[\"{}\",\"{}\"]", name.trim(), moves.join(" ")));
    }
    fs::create_dir_all("website/local").expect("no pude crear website/local");
    fs::write("website/local/openings.js", format!("const OPENINGS=[{}]\n", rows.join(","))).expect("no pude escribir");
    println!("{} aperturas", rows.len());
}

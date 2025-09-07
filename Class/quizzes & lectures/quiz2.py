def to_html(names):
    html_string = "<ul>\n"
    
    for name in names:
        html_string += f"  <li>{name}</li>\n"
    
    html_string += "</ul>"
    
    return html_string

names = ["Daniel", "Tien", "Vikas"]
print(to_html(names))
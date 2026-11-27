import re

with open('index.html', 'r', encoding='utf-8') as f:
    html = f.read()

def get_col_html(c):
    lines = [f'            <!-- Rack Column {c} -->', f'            <div class="rack-column col-{c}">']
    lines.append('              <div class="col-wall col-back"></div>')
    lines.append('              <div class="col-wall col-left"></div>')
    lines.append('              <div class="col-wall col-right"></div>')
    lines.append('              <div class="col-wall col-top"></div>')
    lines.append('              <div class="col-wall col-bottom"></div>')
    
    for s in range(1, 7):
        lines.append(f'''              <div class="shelf-box sh-{s}">
                <div class="shelf-plank"></div>
                <div class="shelf-led"></div>
                <div class="door-wrapper">
                  <label for="door-col{c}-left" class="door-panel left-door door-col{c}-l"><div class="door-handle"></div></label>
                  <label for="door-col{c}-right" class="door-panel right-door door-col{c}-r"><div class="door-handle"></div></label>
                </div>
              </div>''')
    lines.append('            </div>\n')
    return '\n'.join(lines)

new_grid_content = '\n'.join([get_col_html(c) for c in range(1, 7)])

start_marker = '<div class="cabinet-grid">'
end_marker = '</div>\n      </div>\n\n      <footer class="viewport-footer">'

if start_marker in html and end_marker in html:
    before = html.split(start_marker)[0] + start_marker + '\n'
    after = '\n          ' + end_marker + html.split(end_marker)[1]
    
    with open('index.html', 'w', encoding='utf-8') as f:
        f.write(before + new_grid_content + after)
    print("Updated index.html")
else:
    print("Could not find markers!")

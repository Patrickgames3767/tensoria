// Synthetic orders used throughout Pandas. The duplicated ID and missing unit count are intentional.
export const ORDER_CSV = `order,shop,units,price
101,North,2,40
205,South,5,20
309,North,3,40
410,South,1,20
511,North,,40
205,South,5,20
`;

export const ORDER_ROWS = ORDER_CSV.trim().split("\n").slice(1).map((line) => {
  const [id, shop, units, price] = line.split(",");
  return { id: Number(id), shop, units: units === "" ? null : Number(units), price: Number(price) };
});

export const ORDER_FRAME = `import pandas as pd

orders = pd.DataFrame(
    {"shop": ["North", "South", "North"], "units": [2, 5, 3], "price": [40, 20, 40]},
    index=pd.Index([101, 205, 309], name="order"),
)
`;

export const ORDER_READ = `from io import StringIO
import pandas as pd

csv = """${ORDER_CSV}"""
orders = pd.read_csv(StringIO(csv))
`;

export const ORDER_CLEAN = ORDER_READ + `
# This dataset contains a retried export of order 205.
orders = orders.drop_duplicates().dropna(subset=["units"]).copy()
orders["units"] = orders["units"].astype(int)
`;

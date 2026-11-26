using KStore.Api.Models;

namespace KStore.Api.Data;

public static class SeedData
{
    public static void Initialize(AppDbContext db)
    {
        if (!db.Users.Any(u => u.Username == "admin"))
        {
            db.Users.Add(new User
            {
                Username = "admin",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("admin"),
                IsAdmin = true
            });
        }

        if (!db.Products.Any())
        {
            db.Products.AddRange(
                new Product { Name = "Катана Такэда",  Category = "Катаны",     Description = "Традиционная катана, сталь 1095, закалка хамон.",        Price = 45000 },
                new Product { Name = "Вакидзаси",       Category = "Вакидзаси",  Description = "Короткий меч самурая, парный к катане.",                   Price = 28000 },
                new Product { Name = "Танто Кэйко",     Category = "Танто",      Description = "Клинок прямого профиля, кожаная оплётка.",                 Price = 12500 },
                new Product { Name = "Santoku VG-10",   Category = "Кухонные",   Description = "Японский универсальный нож, 33 слоя дамаска.",             Price = 8900 },
                new Product { Name = "Набор Янагиба",   Category = "Кухонные",   Description = "Три ножа: янагиба, деба, пэтти.",                          Price = 22000 },
                new Product { Name = "Крис Керамбит",   Category = "Экзотика",   Description = "Волнистый клинок, коллекционное издание.",                 Price = 15000 }
            );
        }
        db.SaveChanges();
    }
}
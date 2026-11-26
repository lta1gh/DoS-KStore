using System.Security.Claims;
using KStore.Api.Data;
using KStore.Api.DTOs;
using KStore.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KStore.Api.Controllers;

[ApiController]
[Route("api/admin")]
[Authorize(Roles = "Admin")]
public class AdminController : ControllerBase
{
    private readonly AppDbContext _db;
    public AdminController(AppDbContext db) { _db = db; }

    [HttpGet("users")]
    public async Task<IActionResult> Users() =>
        Ok(await _db.Users
            .Select(u => new { u.Id, u.Username, u.IsAdmin, u.CreatedAt })
            .ToListAsync());

    [HttpPost("users")]
    public async Task<IActionResult> CreateUser(CreateUserDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Username) || dto.Password?.Length < 3)
            return BadRequest(new { error = "Некорректные данные" });
        if (await _db.Users.AnyAsync(u => u.Username == dto.Username))
            return BadRequest(new { error = "Пользователь уже существует" });

        var user = new User
        {
            Username = dto.Username,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
            IsAdmin = dto.IsAdmin
        };
        _db.Users.Add(user);
        await _db.SaveChangesAsync();
        return Ok(new { user.Id });
    }

    [HttpDelete("users/{id}")]
    public async Task<IActionResult> DeleteUser(int id)
    {
        var me = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        if (id == me) return BadRequest(new { error = "Нельзя удалить свою учётку" });
        var user = await _db.Users.FindAsync(id);
        if (user == null) return NotFound();
        _db.Users.Remove(user);
        await _db.SaveChangesAsync();
        return Ok();
    }

    [HttpGet("orders")]
    public async Task<IActionResult> AllOrders()
    {
        var orders = await _db.Orders
            .Include(o => o.User)
            .Include(o => o.Items).ThenInclude(i => i.Product)
            .OrderByDescending(o => o.CreatedAt)
            .Select(o => new
            {
                o.Id, o.CreatedAt, o.Status, o.PaymentMethod, o.Total,
                Username = o.User.Username,
                Items = o.Items.Select(i => new { Name = i.Product.Name, i.Quantity, i.Price })
            })
            .ToListAsync();
        return Ok(orders);
    }

    [HttpPut("orders/{id}/status")]
    public async Task<IActionResult> UpdateStatus(int id, StatusUpdateDto dto)
    {
        var valid = new[] { "Created", "Cancelled", "Collecting", "Collected", "Purchased" };
        if (!valid.Contains(dto.Status)) return BadRequest(new { error = "Неверный статус" });
        var order = await _db.Orders.FindAsync(id);
        if (order == null) return NotFound();
        order.Status = dto.Status;
        await _db.SaveChangesAsync();
        return Ok();
    }
}